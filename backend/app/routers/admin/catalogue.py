from uuid import UUID

from fastapi import APIRouter
from sqlalchemy import select

from app.core.security import Editor
from app.db.session import Db
from app.models import Category, Product
from app.routers.paging import PageNo, PageSize, Search
from app.schemas.catalogue import (
    CategoryIn, CategoryOut, CategoryPatch, ProductImageIn, ProductImageOut, ProductImagePatch, ProductIn, ProductOut,
    ProductPatch, Status, VariantIn, VariantOut, VariantPatch, VariantRows,
)
from app.schemas.common import Page
from app.services import products
from app.services.crud import get, page_of

router = APIRouter(tags=["Admin: products"])


@router.get("/products")
def list_products(
    db: Db, admin: Editor, status: Status | None = None, category: str | None = None, q: Search = None,
    page: PageNo = 1, page_size: PageSize = 20,
) -> Page[ProductOut]:
    return page_of(db, products.find(status, category, q), page, page_size)


@router.post("/products", status_code=201)
def create_product(db: Db, admin: Editor, data: ProductIn) -> ProductOut:
    return products.products.create(db, admin, data)


@router.get("/products/{id}")
def read_product(db: Db, admin: Editor, id: UUID) -> ProductOut:
    return get(db, Product, id)


@router.patch("/products/{id}")
def change_product(db: Db, admin: Editor, id: UUID, data: ProductPatch) -> ProductOut:
    return products.products.change(db, admin, id, data)


@router.delete("/products/{id}", status_code=204)
def archive_product(db: Db, admin: Editor, id: UUID) -> None:
    products.products.remove(db, admin, id)


@router.post("/products/{id}/variants", status_code=201)
def add_variant(db: Db, admin: Editor, id: UUID, data: VariantIn) -> VariantOut:
    return products.add_variant(db, admin, id, data)


@router.patch("/variants")
def change_variants(db: Db, admin: Editor, data: VariantRows) -> list[VariantOut]:
    """Saves many prices at once. If one row is refused, none are saved."""
    return products.change_variants(db, admin, data.items)


@router.patch("/variants/{id}")
def change_variant(db: Db, admin: Editor, id: UUID, data: VariantPatch) -> VariantOut:
    return products.variants.change(db, admin, id, data)


@router.delete("/variants/{id}", status_code=204)
def remove_variant(db: Db, admin: Editor, id: UUID) -> None:
    products.remove_variant(db, admin, id)


@router.post("/products/{id}/images", status_code=201)
def add_image(db: Db, admin: Editor, id: UUID, data: ProductImageIn) -> ProductImageOut:
    return products.add_image(db, admin, id, data)


@router.patch("/product-images/{id}")
def change_image(db: Db, admin: Editor, id: UUID, data: ProductImagePatch) -> ProductImageOut:
    return products.change_image(db, admin, id, data)


@router.delete("/product-images/{id}", status_code=204)
def remove_image(db: Db, admin: Editor, id: UUID) -> None:
    products.remove_image(db, admin, id)


@router.get("/categories")
def list_categories(db: Db, admin: Editor) -> list[CategoryOut]:
    return db.scalars(select(Category).order_by(Category.sort_order, Category.slug)).all()


@router.post("/categories", status_code=201)
def create_category(db: Db, admin: Editor, data: CategoryIn) -> CategoryOut:
    return products.categories.create(db, admin, data)


@router.patch("/categories/{id}")
def change_category(db: Db, admin: Editor, id: UUID, data: CategoryPatch) -> CategoryOut:
    return products.categories.change(db, admin, id, data)


@router.delete("/categories/{id}", status_code=204)
def delete_category(db: Db, admin: Editor, id: UUID) -> None:
    products.categories.remove(db, admin, id)
