"""Settings, people, publishing and the overview screen."""
import logging
from datetime import UTC, datetime, timedelta
from uuid import UUID

from pydantic import ValidationError
from sqlalchemy import and_, func, or_, select, text
from sqlalchemy.orm import Session, joinedload

from app.core.errors import ApiError, invalid
from app.integrations import cloudflare, firebase
from app.models import (
    Admin, AuditLog, Category, Enquiry, Faq, GalleryImage, Product, ProductImage, PublishEvent, Service,
    WebsiteSetting,
)
from app.schemas.admin import SETTINGS, AdminIn, AdminPatch, SettingIn
from app.services.crud import get, plain, record, refuse_if_outdated

log = logging.getLogger("snf")
PAUSE = timedelta(minutes=3)
GIVE_UP = timedelta(minutes=20)


# Settings

def save_setting(db: Session, admin: Admin, key: str, data: SettingIn) -> WebsiteSetting:
    if key not in SETTINGS:
        raise ApiError("not_found")
    shape, is_public = SETTINGS[key]
    try:
        value = plain(shape.validate_python(data.value))
    except ValidationError as error:
        raise ApiError("validation_error", fields={
            ".".join(["value", *map(str, e["loc"])]): e["type"] for e in error.errors()}) from error
    setting = db.get(WebsiteSetting, key, with_for_update=True)
    if setting:
        refuse_if_outdated(setting, data.updated_at)
    else:
        setting = WebsiteSetting(key=key)
        db.add(setting)
    setting.value, setting.is_public, setting.updated_by = value, is_public, admin.id
    db.flush()
    record(db, admin, "update", "setting", key, ["value"], affects_site=is_public)
    db.commit()
    db.refresh(setting)
    return setting


# People

def add_admin(db: Session, owner: Admin, data: AdminIn) -> Admin:
    email = data.email.lower()
    if db.scalar(select(Admin.id).where(Admin.email == email)):
        raise ApiError("conflict", "This person is already on the list.", fields={"email": "taken"})
    person = Admin(firebase_uid=firebase.find_or_create_user(email, data.display_name), email=email,
                   display_name=data.display_name, role=data.role)
    db.add(person)
    db.flush()
    record(db, owner, "create", "admin", person.id, affects_site=False)
    db.commit()
    db.refresh(person)
    return person


def change_admin(db: Session, owner: Admin, id: UUID, data: AdminPatch) -> Admin:
    # All owners are locked together, so two owners cannot remove each other at the same moment.
    owners = db.scalars(select(Admin).where(Admin.role == "owner", Admin.is_active)
                        .order_by(Admin.id).with_for_update()).all()
    person = get(db, Admin, id, lock=True)
    refuse_if_outdated(person, data.updated_at)
    was_active = person.is_active
    changed = {n for n in data.model_fields_set - {"updated_at"} if getattr(data, n) != getattr(person, n)}
    for name in changed:
        if getattr(data, name) is None:
            raise invalid(**{name: "required"})
        setattr(person, name, getattr(data, name))
    if [o.id for o in owners] == [person.id] and not (person.role == "owner" and person.is_active):
        raise ApiError("conflict", "The last owner cannot be removed.")
    record(db, owner, "update", "admin", id, changed, affects_site=False)
    db.commit()
    db.refresh(person)
    if was_active and not person.is_active:
        try:  # access is already closed by the line above. This also ends the Firebase session
            firebase.end_sessions(person.firebase_uid)
        except ApiError:
            log.warning("firebase sessions not ended", extra={"admin_id": str(id)})
    return person


# Publishing

def _not_live():
    live = select(func.max(PublishEvent.content_read_at)).where(PublishEvent.status == "live").scalar_subquery()
    return and_(AuditLog.affects_site, or_(live.is_(None), AuditLog.created_at > live))


def unpublished_count(db: Session) -> int:
    return db.scalar(select(func.count()).select_from(AuditLog).where(_not_live()))


def _latest_publish(db: Session) -> PublishEvent | None:
    return db.scalar(select(PublishEvent).order_by(PublishEvent.created_at.desc()).limit(1))


def publish(db: Session, admin: Admin) -> PublishEvent:
    db.execute(text("SELECT pg_advisory_xact_lock(7301)"))  # one at a time
    last = _latest_publish(db)
    if last and last.status != "failed" and datetime.now(UTC) - last.created_at < PAUSE:
        raise ApiError("conflict", "The site is already being published. Please wait a few minutes.")
    event = PublishEvent(admin_id=admin.id, change_count=unpublished_count(db))
    db.add(event)
    db.commit()
    if not cloudflare.start_build():
        event.status, event.error, event.finished_at = "failed", "build_not_started", datetime.now(UTC)
        db.commit()
        raise ApiError("service_unavailable", "Publishing could not start. The current site is unchanged.")
    db.refresh(event)
    return event


def publish_state(db: Session) -> dict:
    last = _latest_publish(db)
    if last and last.status == "requested":
        read_at = cloudflare.live_content_time()
        if read_at and read_at >= last.created_at:
            last.status, last.content_read_at, last.finished_at = "live", read_at, datetime.now(UTC)
        elif datetime.now(UTC) - last.created_at > GIVE_UP:
            last.status, last.error, last.finished_at = "failed", "no_new_version_seen", datetime.now(UTC)
        db.commit()
    events = db.scalars(select(PublishEvent).options(joinedload(PublishEvent.admin))
                        .order_by(PublishEvent.created_at.desc()).limit(20)).all()
    changes = db.scalars(select(AuditLog).options(joinedload(AuditLog.admin)).where(_not_live())
                         .order_by(AuditLog.created_at.desc()).limit(30)).all()
    return {"unpublished": unpublished_count(db), "changes": changes, "items": events}


# Overview

def dashboard(db: Session) -> dict:
    count = lambda model, *where: db.scalar(select(func.count()).select_from(model).where(*where))  # noqa: E731
    no_marathi = lambda *columns: or_(*(and_(c.is_not(None), c["mr"].astext.is_(None)) for c in columns))  # noqa: E731
    sample = db.get(WebsiteSetting, "content_status")
    return {
        "products_total": count(Product, Product.status != "archived"),
        "products_active": count(Product, Product.status == "active"),
        "enquiries_total": count(Enquiry),
        "enquiries_new": count(Enquiry, Enquiry.status == "new"),
        "latest_enquiries": db.scalars(select(Enquiry).options(joinedload(Enquiry.assignee))
                                       .order_by(Enquiry.created_at.desc()).limit(5)).all(),
        "attention": {
            "products_without_photo": count(Product, Product.status != "archived", ~Product.images.any()),
            "stand_in_photos": count(ProductImage, ProductImage.is_stand_in) + count(GalleryImage, GalleryImage.is_stand_in),
            "missing_marathi": (
                count(Product, Product.status != "archived", no_marathi(Product.name, Product.short_description, Product.description))
                + count(Category, no_marathi(Category.name, Category.description))
                + count(Service, Service.status != "archived", no_marathi(Service.name, Service.summary, Service.description))
                + count(Faq, no_marathi(Faq.question, Faq.answer))),
            "unsent_notices": count(Enquiry, Enquiry.status == "new", Enquiry.email_sent_at.is_(None)),
            "sample_content": bool(sample and sample.value["temporary"]),
        },
        "unpublished": unpublished_count(db),
    }
