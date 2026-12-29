from uuid import UUID

from fastapi import APIRouter
from sqlalchemy import select

from app.core.security import Editor
from app.db.session import Db
from app.models import BlogPost, GalleryCategory, GalleryImage
from app.routers.paging import PageNo, PageSize
from app.schemas import content as shapes
from app.schemas.common import Page
from app.services import content
from app.services.crud import Resource, get, page_of

router = APIRouter()


def content_router(path: str, resource: Resource, create_shape, patch_shape, out) -> APIRouter:
    """The same five addresses for each kind of content."""
    r = APIRouter(prefix=f"/{path}", tags=[f"Admin: {path}"])
    model = resource.model
    order = (model.created_at.desc(),) if model is BlogPost else (model.sort_order, model.created_at)

    @r.get("", name=f"list_{path}")
    def list_items(db: Db, admin: Editor, page: PageNo = 1, page_size: PageSize = 100) -> Page[out]:
        return page_of(db, select(model).order_by(*order), page, page_size)

    @r.post("", status_code=201, name=f"create_{path}")
    def create_item(db: Db, admin: Editor, data: create_shape) -> out:
        return resource.create(db, admin, data)

    @r.get("/{id}", name=f"read_{path}")
    def read_item(db: Db, admin: Editor, id: UUID) -> out:
        return get(db, model, id)

    @r.patch("/{id}", name=f"change_{path}")
    def change_item(db: Db, admin: Editor, id: UUID, data: patch_shape) -> out:
        return resource.change(db, admin, id, data)

    @r.delete("/{id}", status_code=204, name=f"remove_{path}")
    def remove_item(db: Db, admin: Editor, id: UUID) -> None:
        resource.remove(db, admin, id)

    return r


for args in (
    ("services", content.services, shapes.ServiceIn, shapes.ServicePatch, shapes.ServiceOut),
    ("branches", content.branches, shapes.BranchIn, shapes.BranchPatch, shapes.BranchOut),
    ("testimonials", content.testimonials, shapes.TestimonialIn, shapes.TestimonialPatch, shapes.TestimonialOut),
    ("faqs", content.faqs, shapes.FaqIn, shapes.FaqPatch, shapes.FaqOut),
    ("posts", content.posts, shapes.PostIn, shapes.PostPatch, shapes.PostOut),
):
    router.include_router(content_router(*args))

gallery = APIRouter(tags=["Admin: gallery"])


@gallery.get("/gallery")
def list_gallery(
    db: Db, admin: Editor, category: str | None = None, page: PageNo = 1, page_size: PageSize = 20,
) -> Page[shapes.GalleryImageOut]:
    query = select(GalleryImage).join(GalleryImage.category).order_by(GalleryImage.sort_order, GalleryImage.created_at)
    return page_of(db, query.where(GalleryCategory.slug == category) if category else query, page, page_size)


@gallery.post("/gallery", status_code=201)
def add_photo(db: Db, admin: Editor, data: shapes.GalleryImageIn) -> shapes.GalleryImageOut:
    return content.add_gallery_image(db, admin, data)


@gallery.patch("/gallery/{id}")
def change_photo(db: Db, admin: Editor, id: UUID, data: shapes.GalleryImagePatch) -> shapes.GalleryImageOut:
    return content.gallery.change(db, admin, id, data)


@gallery.delete("/gallery/{id}", status_code=204)
def remove_photo(db: Db, admin: Editor, id: UUID) -> None:
    content.remove_gallery_image(db, admin, id)


@gallery.get("/gallery-categories")
def list_gallery_categories(db: Db, admin: Editor) -> list[shapes.GalleryCategoryOut]:
    return db.scalars(select(GalleryCategory).order_by(GalleryCategory.sort_order)).all()


@gallery.post("/gallery-categories", status_code=201)
def create_gallery_category(db: Db, admin: Editor, data: shapes.GalleryCategoryIn) -> shapes.GalleryCategoryOut:
    return content.gallery_categories.create(db, admin, data)


@gallery.patch("/gallery-categories/{id}")
def change_gallery_category(
    db: Db, admin: Editor, id: UUID, data: shapes.GalleryCategoryPatch,
) -> shapes.GalleryCategoryOut:
    return content.gallery_categories.change(db, admin, id, data)


@gallery.delete("/gallery-categories/{id}", status_code=204)
def delete_gallery_category(db: Db, admin: Editor, id: UUID) -> None:
    content.gallery_categories.remove(db, admin, id)


router.include_router(gallery)
pages = APIRouter(prefix="/pages", tags=["Admin: pages"])


@pages.get("/{page_key}")
def read_page(db: Db, admin: Editor, page_key: str) -> list[shapes.SectionOut]:
    return content.sections(db, page_key, only_active=False)


@pages.put("/{page_key}/{section_key}")
def save_section(
    db: Db, admin: Editor, page_key: str, section_key: str, data: shapes.SectionIn,
) -> shapes.SectionOut:
    """Privacy, terms and refund texts can be changed only by an owner."""
    return content.save_section(db, admin, page_key, section_key, data)


router.include_router(pages)
