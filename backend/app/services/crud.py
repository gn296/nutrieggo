"""Create, change and remove for every kind of content, with history and protection against lost edits."""
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import ApiError
from app.integrations import cloudinary
from app.models import Admin, AuditLog, Base
from app.schemas.common import ImageRef


def record(db: Session, admin: Admin, action: str, entity: str, entity_id: Any, fields=(), affects_site=True) -> None:
    """Field names only, never values, so customer details are not copied into the history."""
    db.add(AuditLog(admin_id=admin.id, action=action, entity=entity, entity_id=str(entity_id),
                    changed_fields=sorted(fields), affects_site=affects_site))


def get(db: Session, model: type[Base], id: UUID | str, lock: bool = False):
    found = db.get(model, id, with_for_update=lock, populate_existing=lock)
    if found is None:
        raise ApiError("not_found")
    return found


def refuse_if_outdated(item, seen: datetime | None) -> None:
    if item.updated_at != seen:
        raise ApiError("conflict", "Someone else changed this after you opened it. Reload to see their version.")


def page_of(db: Session, query, page: int, page_size: int) -> dict:
    total = db.scalar(select(func.count()).select_from(query.order_by(None).subquery()))
    items = db.scalars(query.limit(page_size).offset((page - 1) * page_size)).unique().all()
    return {"items": items, "page": page, "page_size": page_size, "total": total}


def _photos(value) -> list[ImageRef]:
    """Every photo inside a value, however deep."""
    if isinstance(value, ImageRef):
        return [value]
    if isinstance(value, BaseModel):
        return [p for name in type(value).model_fields for p in _photos(getattr(value, name))]
    if isinstance(value, list):
        return [p for item in value for p in _photos(item)]
    return []


def _saved_photos(value) -> dict[str, dict]:
    if isinstance(value, dict):
        own = {value["public_id"]: value} if "public_id" in value else {}
        return own | {k: v for item in value.values() for k, v in _saved_photos(item).items()}
    if isinstance(value, list):
        return {k: v for item in value for k, v in _saved_photos(item).items()}
    return {}


def check_photos(value, saved=None) -> None:
    """Fills in the true size of each photo. A photo that was already here is not checked again."""
    known = _saved_photos(saved)
    for photo in _photos(value):
        old = known.get(photo.public_id)
        photo.width, photo.height = (
            (old["width"], old["height"]) if old else cloudinary.inspect(photo.public_id, "content"))


def plain(value):
    """For saving: models become dictionaries, and languages not filled in are left out."""
    if isinstance(value, BaseModel):
        found = {name: plain(getattr(value, name)) for name in type(value).model_fields}
        return {name: item for name, item in found.items() if item is not None}
    if isinstance(value, list):
        return [plain(item) for item in value]
    return value


@dataclass(frozen=True)
class Resource:
    model: type[Base]
    entity: str
    archives: bool = False  # Delete moves it to "archived" instead of removing it
    after_change: Callable[[Session, Any], None] | None = None

    def create(self, db: Session, admin: Admin, data: BaseModel, **extra):
        check_photos(data)
        item = self.model(**{name: plain(getattr(data, name)) for name in type(data).model_fields}, **extra)
        db.add(item)
        self._finish(db, item)
        record(db, admin, "create", self.entity, item.id)
        db.commit()
        return item

    def change(self, db: Session, admin: Admin, id: UUID, data: BaseModel, commit: bool = True):
        item = get(db, self.model, id, lock=True)
        refuse_if_outdated(item, data.updated_at)
        changed = []
        for name in data.model_fields_set - {"updated_at", "id"}:
            old, new = getattr(item, name), getattr(data, name)
            check_photos(new, old)
            new = plain(new)
            if new != old:
                setattr(item, name, new)
                changed.append(name)
        if changed:
            self._finish(db, item)
            record(db, admin, "update", self.entity, item.id, changed)
        if commit:
            db.commit()
        return item

    def remove(self, db: Session, admin: Admin, id: UUID) -> None:
        item = get(db, self.model, id, lock=True)
        if self.archives:
            if item.status == "archived":
                return
            item.status = "archived"
        else:
            db.delete(item)
        db.flush()
        record(db, admin, "archive" if self.archives else "delete", self.entity, id)
        db.commit()

    def _finish(self, db: Session, item) -> None:
        db.flush()
        db.refresh(item)
        if self.after_change:
            self.after_change(db, item)
            db.flush()
