import uuid
from decimal import Decimal

from sqlalchemy import CheckConstraint, ForeignKey, Index, Numeric, Text, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import (
    Base, Id, Sorted, Stamps, has_english, has_english_or_empty, one_of, slug_check,
)


class Category(Id, Sorted, Stamps, Base):
    __tablename__ = "categories"
    __table_args__ = (slug_check(), *has_english("name"), *has_english_or_empty("description"))

    slug: Mapped[str] = mapped_column(Text, unique=True)
    name: Mapped[dict]
    description: Mapped[dict | None]
    image: Mapped[dict | None]
    is_active: Mapped[bool] = mapped_column(server_default=text("true"))


class Product(Id, Sorted, Stamps, Base):
    __tablename__ = "products"
    __table_args__ = (
        slug_check(), *has_english("name"), *has_english_or_empty("short_description", "description"),
        one_of("status", "draft", "active", "archived"),
        Index("ix_products_category_status", "category_id", "status", "sort_order"),
        Index("ix_products_featured", "is_featured", postgresql_where=text("status = 'active'")),
    )

    category_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("categories.id", ondelete="RESTRICT"))
    slug: Mapped[str] = mapped_column(Text, unique=True)
    name: Mapped[dict]
    short_description: Mapped[dict | None]
    description: Mapped[dict | None]
    specifications: Mapped[list] = mapped_column(server_default=text("'[]'"))
    status: Mapped[str] = mapped_column(Text, server_default="draft")
    is_featured: Mapped[bool] = mapped_column(server_default=text("false"))

    category: Mapped[Category] = relationship()
    variants: Mapped[list["ProductVariant"]] = relationship(
        back_populates="product", passive_deletes=True, order_by="(ProductVariant.sort_order, ProductVariant.created_at)")
    images: Mapped[list["ProductImage"]] = relationship(
        back_populates="product", passive_deletes=True,
        order_by="(ProductImage.is_primary.desc(), ProductImage.sort_order, ProductImage.created_at)")


class ProductVariant(Id, Sorted, Stamps, Base):
    __tablename__ = "product_variants"
    __table_args__ = (
        *has_english("label"), one_of("unit", "kg", "pack", "bird", "piece"),
        one_of("availability", "in_stock", "limited", "out_of_stock", "on_request"),
        CheckConstraint("unit_quantity > 0", name="unit_quantity_positive"),
        CheckConstraint("price >= 0", name="price_not_negative"),
        CheckConstraint("compare_at_price IS NULL OR (price IS NOT NULL AND compare_at_price > price)",
                        name="compare_above_price"),
        CheckConstraint("min_quantity >= 1", name="min_quantity"),
        CheckConstraint("max_quantity >= min_quantity", name="max_quantity"),
        Index("ix_product_variants_product", "product_id", "sort_order"),
    )

    product_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"))
    label: Mapped[dict]
    unit: Mapped[str] = mapped_column(Text)
    unit_quantity: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    price: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
    compare_at_price: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
    availability: Mapped[str] = mapped_column(Text, server_default="in_stock")
    min_quantity: Mapped[int] = mapped_column(server_default=text("1"))
    max_quantity: Mapped[int | None]
    is_active: Mapped[bool] = mapped_column(server_default=text("true"))
    product: Mapped[Product] = relationship(back_populates="variants")


class ProductImage(Id, Sorted, Stamps, Base):
    __tablename__ = "product_images"
    __table_args__ = (
        *has_english("alt_text"),
        # The same stand-in photo may serve two products. A real photo may not.
        Index("uq_product_images_public_id", "public_id", unique=True, postgresql_where=text("NOT is_stand_in")),
        Index("uq_product_images_primary", "product_id", unique=True, postgresql_where=text("is_primary")),
        Index("ix_product_images_product", "product_id"),
    )

    product_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"))
    public_id: Mapped[str] = mapped_column(Text)
    width: Mapped[int]
    height: Mapped[int]
    alt_text: Mapped[dict]
    is_primary: Mapped[bool] = mapped_column(server_default=text("false"))
    is_stand_in: Mapped[bool] = mapped_column(server_default=text("false"))
    source_note: Mapped[str | None] = mapped_column(Text)
    product: Mapped[Product] = relationship(back_populates="images")
