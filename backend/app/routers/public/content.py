from typing import Any, Literal

from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.core.errors import ApiError
from app.db.session import Db
from app.models import (
    BlogPost, Branch, Faq, GalleryCategory, GalleryImage, Service, Testimonial, WebsiteSetting,
)
from app.routers.paging import PageNo, PageSize
from app.schemas.common import Page
from app.schemas.content import (
    BranchPublic, FaqPublic, GalleryCategoryPublic, GalleryImagePublic, PostPublic, PostRow, SectionPublic,
    ServicePublic, TestimonialPublic,
)
from app.services import content
from app.services.crud import page_of

router = APIRouter(tags=["Content"])


def active(model):
    return select(model).where(model.status == "active").order_by(model.sort_order, model.created_at)


@router.get("/services")
def list_services(db: Db) -> list[ServicePublic]:
    return db.scalars(active(Service)).all()


@router.get("/branches")
def list_branches(db: Db) -> list[BranchPublic]:
    return db.scalars(active(Branch)).all()


@router.get("/testimonials")
def list_testimonials(db: Db) -> list[TestimonialPublic]:
    return db.scalars(active(Testimonial)).all()


@router.get("/faqs")
def list_faqs(db: Db, topic: str | None = None) -> list[FaqPublic]:
    query = select(Faq).where(Faq.is_active).order_by(Faq.sort_order, Faq.created_at)
    return db.scalars(query.where(Faq.topic == topic) if topic else query).all()


@router.get("/gallery-categories")
def list_gallery_categories(db: Db) -> list[GalleryCategoryPublic]:
    return db.scalars(
        select(GalleryCategory).where(select(GalleryImage.id).where(
            GalleryImage.category_id == GalleryCategory.id, GalleryImage.is_active).exists())
        .order_by(GalleryCategory.sort_order)).all()


@router.get("/gallery")
def list_gallery(db: Db, category: str | None = None, page: PageNo = 1, page_size: PageSize = 20) -> Page[GalleryImagePublic]:
    query = (select(GalleryImage).join(GalleryImage.category).options(joinedload(GalleryImage.category))
             .where(GalleryImage.is_active).order_by(GalleryImage.sort_order, GalleryImage.created_at))
    return page_of(db, query.where(GalleryCategory.slug == category) if category else query, page, page_size)


@router.get("/posts")
def list_posts(
    db: Db, type: Literal["training", "article"] | None = None, page: PageNo = 1, page_size: PageSize = 20,
) -> Page[PostRow]:
    query = select(BlogPost).where(BlogPost.status == "published").order_by(BlogPost.published_at.desc())
    return page_of(db, query.where(BlogPost.post_type == type) if type else query, page, page_size)


@router.get("/posts/{slug}")
def read_post(db: Db, slug: str) -> PostPublic:
    post = db.scalar(select(BlogPost).where(BlogPost.slug == slug, BlogPost.status == "published"))
    if post is None:
        raise ApiError("not_found")
    return post


@router.get("/pages/{page_key}")
def read_page(db: Db, page_key: str) -> list[SectionPublic]:
    return content.sections(db, page_key, only_active=True)


@router.get("/settings")
def read_settings(db: Db) -> dict[str, Any]:
    return {s.key: s.value for s in db.scalars(select(WebsiteSetting).where(WebsiteSetting.is_public))}
