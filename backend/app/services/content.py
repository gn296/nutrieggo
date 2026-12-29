from datetime import UTC, datetime

from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ApiError
from app.integrations import cloudinary
from app.models import (
    Admin, BlogPost, Branch, Faq, GalleryCategory, GalleryImage, PageSection, Service, Testimonial,
)
from app.schemas.content import PAGES, POLICIES, GalleryImageIn, SectionIn
from app.services.crud import Resource, check_photos, get, plain, record, refuse_if_outdated


def _stamp_first_publish(db: Session, post: BlogPost) -> None:
    if post.status == "published" and post.published_at is None:
        post.published_at = datetime.now(UTC)


services = Resource(Service, "service", archives=True)
branches = Resource(Branch, "branch", archives=True)
testimonials = Resource(Testimonial, "testimonial", archives=True)
faqs = Resource(Faq, "faq")
posts = Resource(BlogPost, "post", archives=True, after_change=_stamp_first_publish)
gallery_categories = Resource(GalleryCategory, "gallery_category")
gallery = Resource(GalleryImage, "gallery_image")


def add_gallery_image(db: Session, admin: Admin, data: GalleryImageIn) -> GalleryImage:
    width, height = cloudinary.inspect(data.public_id, "gallery")
    return gallery.create(db, admin, data, width=width, height=height)


def remove_gallery_image(db: Session, admin: Admin, id) -> None:
    image = get(db, GalleryImage, id)
    gallery.remove(db, admin, id)
    if not image.is_stand_in:
        cloudinary.remove(image.public_id)


def sections(db: Session, page_key: str, only_active: bool) -> list[PageSection]:
    if page_key not in PAGES:
        raise ApiError("not_found")
    query = select(PageSection).where(PageSection.page_key == page_key).order_by(PageSection.sort_order)
    if only_active:
        query = query.where(PageSection.is_active)
    return list(db.scalars(query))


def save_section(db: Session, admin: Admin, page_key: str, section_key: str, data: SectionIn) -> PageSection:
    shape = PAGES.get(page_key, {}).get(section_key)
    if shape is None:
        raise ApiError("not_found")
    if page_key in POLICIES and admin.role != "owner":
        raise ApiError("not_authorised")
    section = db.scalar(select(PageSection).where(
        PageSection.page_key == page_key, PageSection.section_key == section_key).with_for_update())
    try:
        content = shape.model_validate(data.content)
    except ValidationError as error:
        raise ApiError("validation_error", fields={
            ".".join(["content", *map(str, e["loc"])]): "required" if e["type"] == "missing" else e["type"]
            for e in error.errors()}) from error
    if section:
        refuse_if_outdated(section, data.updated_at)
    else:
        section = PageSection(page_key=page_key, section_key=section_key, sort_order=list(PAGES[page_key]).index(section_key))
        db.add(section)
    check_photos(content, section.content)
    section.content, section.is_active = plain(content), data.is_active
    db.flush()
    record(db, admin, "update", "page_section", f"{page_key}/{section_key}", ["content"])
    db.commit()
    db.refresh(section)
    return section
