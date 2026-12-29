from uuid import UUID

from sqlalchemy import exists, or_, select, update
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.errors import ApiError, invalid
from app.integrations import cloudinary
from app.models import Admin, Category, Product, ProductImage, ProductVariant
from app.schemas.catalogue import ProductImageIn, VariantIn, VariantRow
from app.services.crud import Resource, get, page_of, record

PARTS = (joinedload(Product.category), selectinload(Product.variants), selectinload(Product.images))


def require_sellable(db: Session, product: Product) -> None:
    """An active product must have something to buy and something to see."""
    if product.status != "active":
        return
    if not db.scalar(select(exists().where(ProductVariant.product_id == product.id, ProductVariant.is_active))):
        raise invalid(status="needs_option")
    if not db.scalar(select(exists().where(ProductImage.product_id == product.id))):
        raise invalid(status="needs_photo")


products = Resource(Product, "product", archives=True, after_change=require_sellable)
categories = Resource(Category, "category")
variants = Resource(ProductVariant, "variant", after_change=lambda db, v: require_sellable(db, v.product))


def matching(text: str, *columns):
    """Search in every language. % and _ are searched for as ordinary characters."""
    return or_(*(c[lang].astext.icontains(text, autoescape=True) for c in columns for lang in ("en", "mr")))


def find(status: str | None = None, category: str | None = None, q: str | None = None):
    query = select(Product).join(Product.category).options(*PARTS)
    if status:
        query = query.where(Product.status == status)
    if category:
        query = query.where(Category.slug == category)
    if q:
        query = query.where(matching(q, Product.name))
    return query.order_by(Category.sort_order, Product.sort_order, Product.slug)


# Public side

def on_sale(**filters):
    return find(status="active", **filters).where(Category.is_active)


def tidy(product: Product) -> Product:
    """Hides switched-off options. The object is detached first, so nothing is saved."""
    product.variants = [v for v in product.variants if v.is_active]
    return product


def public_page(db: Session, page: int, page_size: int, featured: bool | None, in_stock: bool | None, **filters) -> dict:
    query = on_sale(**filters)
    if featured is not None:
        query = query.where(Product.is_featured == featured)
    if in_stock:
        query = query.where(Product.variants.any(
            ProductVariant.is_active & ProductVariant.availability.in_(("in_stock", "limited"))))
    found = page_of(db, query, page, page_size)
    db.expunge_all()
    found["items"] = [tidy(p) for p in found["items"]]
    return found


def public_one(db: Session, slug: str) -> Product:
    product = db.scalar(on_sale().where(Product.slug == slug))
    if product is None:
        raise ApiError("not_found")
    related = db.scalars(on_sale(category=product.category.slug).where(Product.id != product.id).limit(4)).unique().all()
    db.expunge_all()
    product.related = [tidy(p) for p in related]
    return tidy(product)


# Options

def add_variant(db: Session, admin: Admin, product_id: UUID, data: VariantIn) -> ProductVariant:
    get(db, Product, product_id, lock=True)
    return variants.create(db, admin, data, product_id=product_id)


def change_variants(db: Session, admin: Admin, rows: list[VariantRow]) -> list[ProductVariant]:
    # Always locked in the same order, so two people saving at once cannot block each other.
    done = {row.id: variants.change(db, admin, row.id, row, commit=False) for row in sorted(rows, key=lambda r: r.id)}
    db.commit()
    return [done[row.id] for row in rows]


def remove_variant(db: Session, admin: Admin, id: UUID) -> None:
    product = get(db, Product, get(db, ProductVariant, id).product_id, lock=True)
    db.delete(get(db, ProductVariant, id))
    db.flush()
    require_sellable(db, product)
    record(db, admin, "delete", "variant", id)
    db.commit()


# Photos

def _only_primary(db: Session, image: ProductImage) -> None:
    db.execute(update(ProductImage).where(
        ProductImage.product_id == image.product_id, ProductImage.id != image.id, ProductImage.is_primary,
    ).values(is_primary=False))


def add_image(db: Session, admin: Admin, product_id: UUID, data: ProductImageIn) -> ProductImage:
    width, height = cloudinary.inspect(data.public_id, "products")
    product = get(db, Product, product_id, lock=True)
    held = db.scalars(select(ProductImage).where(ProductImage.product_id == product_id)).all()
    if len(held) >= 8:
        raise ApiError("conflict", "A product can have at most 8 photos.")
    values = data.model_dump(exclude_none=True) | {"width": width, "height": height}
    values["is_primary"] = data.is_primary or not held
    if values["is_primary"]:
        for image in held:
            image.is_primary = False
        db.flush()
    image = ProductImage(product_id=product.id, **values)
    db.add(image)
    db.flush()
    record(db, admin, "create", "product_image", image.id)
    db.commit()
    db.refresh(image)
    return image


def change_image(db: Session, admin: Admin, id: UUID, data) -> ProductImage:
    image = get(db, ProductImage, id)
    get(db, Product, image.product_id, lock=True)
    if data.is_primary is False and image.is_primary:
        raise invalid(is_primary="choose_another_first")
    if data.is_primary:
        _only_primary(db, image)
    return Resource(ProductImage, "product_image").change(db, admin, id, data)


def remove_image(db: Session, admin: Admin, id: UUID) -> None:
    image = get(db, ProductImage, id)
    product = get(db, Product, image.product_id, lock=True)
    db.delete(image)
    db.flush()
    require_sellable(db, product)
    if image.is_primary and (following := db.scalar(
            select(ProductImage).where(ProductImage.product_id == product.id)
            .order_by(ProductImage.sort_order, ProductImage.created_at).limit(1))):
        following.is_primary = True
    record(db, admin, "delete", "product_image", id)
    db.commit()
    if not image.is_stand_in:
        cloudinary.remove(image.public_id)
