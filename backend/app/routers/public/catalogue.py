from fastapi import APIRouter
from sqlalchemy import select

from app.db.session import Db
from app.models import Category, Product
from app.routers.paging import PageNo, PageSize, Search
from app.schemas.catalogue import CategoryPublic, ProductDetail, ProductPublic
from app.schemas.common import Page
from app.services import products

router = APIRouter(tags=["Products"])


@router.get("/categories")
def list_categories(db: Db) -> list[CategoryPublic]:
    """Categories that are switched on and hold at least one active product."""
    return db.scalars(
        select(Category).where(Category.is_active, select(Product.id).where(
            Product.category_id == Category.id, Product.status == "active").exists())
        .order_by(Category.sort_order, Category.slug)).all()


@router.get("/products")
def list_products(
    db: Db, category: str | None = None, featured: bool | None = None, in_stock: bool | None = None,
    q: Search = None, page: PageNo = 1, page_size: PageSize = 20,
) -> Page[ProductPublic]:
    return products.public_page(db, page, page_size, featured, in_stock, category=category, q=q)


@router.get("/products/{slug}")
def read_product(db: Db, slug: str) -> ProductDetail:
    return products.public_one(db, slug)
