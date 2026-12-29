from datetime import UTC, datetime
from uuid import UUID

from fastapi import APIRouter
from sqlalchemy import select, update
from sqlalchemy.orm import joinedload

from app.core.limits import upload_limit
from app.core.security import Editor, Owner
from app.db.session import Db
from app.integrations import cloudinary
from app.models import Admin, AuditLog, WebsiteSetting
from app.routers.paging import PageNo, PageSize
from app.schemas.admin import (
    AdminIn, AdminPatch, AuditOut, Dashboard, Profile, ProfilePatch, PublishOut, PublishState, SettingIn, SettingOut,
    UploadPermit, UploadRequest,
)
from app.schemas.common import Page
from app.services import site
from app.services.crud import page_of

router = APIRouter(tags=["Admin: site"])


@router.get("/me")
def read_me(db: Db, admin: Editor) -> Profile:
    # updated_at stays as it was: a visit is not an edit, and must not block an owner who has the People screen open.
    db.execute(update(Admin).where(Admin.id == admin.id).values(
        last_login_at=datetime.now(UTC), updated_at=Admin.updated_at))
    db.commit()
    db.refresh(admin)
    return admin


@router.patch("/me")
def change_me(db: Db, admin: Editor, data: ProfilePatch) -> Profile:
    admin.display_name = data.display_name
    db.commit()
    db.refresh(admin)
    return admin


@router.get("/dashboard")
def dashboard(db: Db, admin: Editor) -> Dashboard:
    return site.dashboard(db)


@router.post("/uploads/signature")
def upload_signature(admin: Editor, data: UploadRequest) -> UploadPermit:
    upload_limit.check(str(admin.id))
    return cloudinary.upload_permit(data.kind)


@router.get("/settings")
def list_settings(db: Db, admin: Editor) -> list[SettingOut]:
    return db.scalars(select(WebsiteSetting).order_by(WebsiteSetting.key)).all()


@router.put("/settings/{key}")
def save_setting(db: Db, owner: Owner, key: str, data: SettingIn) -> SettingOut:
    return site.save_setting(db, owner, key, data)


@router.get("/admins")
def list_admins(db: Db, owner: Owner) -> list[Profile]:
    return db.scalars(select(Admin).order_by(Admin.created_at)).all()


@router.post("/admins", status_code=201)
def add_admin(db: Db, owner: Owner, data: AdminIn) -> Profile:
    """The dashboard then asks Firebase to email this person a link to set a password."""
    return site.add_admin(db, owner, data)


@router.patch("/admins/{id}")
def change_admin(db: Db, owner: Owner, id: UUID, data: AdminPatch) -> Profile:
    return site.change_admin(db, owner, id, data)


@router.get("/audit-log")
def audit_log(db: Db, owner: Owner, page: PageNo = 1, page_size: PageSize = 50) -> Page[AuditOut]:
    query = select(AuditLog).options(joinedload(AuditLog.admin)).order_by(AuditLog.created_at.desc())
    return page_of(db, query, page, page_size)


@router.post("/publish", status_code=202)
def publish(db: Db, admin: Editor) -> PublishOut:
    return site.publish(db, admin)


@router.get("/publish")
def publish_state(db: Db, admin: Editor) -> PublishState:
    return site.publish_state(db)
