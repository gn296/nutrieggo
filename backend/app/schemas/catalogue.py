import uuid
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import Field

from app.schemas.common import (
    AdminOut, ImageOut, ImageRef, In, LongWords, Out, PublicId, Short, Slug, Stamped, Words, partial,
)

Money = Annotated[Decimal, Field(ge=0, max_digits=10, decimal_places=2)]
Availability = Literal["in_stock", "limited", "out_of_stock", "on_request"]
Status = Literal["draft", "active", "archived"]
Order = Annotated[int, Field(ge=0, le=100_000)]


class CategoryIn(In):
    slug: Slug
    name: Words
    description: LongWords | None = None
    image: ImageRef | None = None
    is_active: bool = True
    sort_order: Order = 0


CategoryPatch = partial(CategoryIn)


class CategoryPublic(Out):
    slug: str
    name: Words
    description: LongWords | None
    image: ImageOut | None


class CategoryOut(CategoryPublic, AdminOut):
    is_active: bool
    sort_order: int


class VariantIn(In):
    label: Words
    unit: Literal["kg", "pack", "bird", "piece"]
    unit_quantity: Annotated[Decimal, Field(gt=0, max_digits=10, decimal_places=2)]
    price: Money | None = None
    compare_at_price: Money | None = None
    availability: Availability = "in_stock"
    min_quantity: Annotated[int, Field(ge=1, le=100_000)] = 1
    max_quantity: Annotated[int, Field(ge=1, le=100_000)] | None = None
    is_active: bool = True
    sort_order: Order = 0


VariantPatch = partial(VariantIn)


class VariantRow(VariantPatch):
    id: uuid.UUID


class VariantRows(In):
    """The quick price screen saves all its rows at once: all of them, or none."""
    items: Annotated[list[VariantRow], Field(min_length=1, max_length=200)]


class VariantPublic(Out):
    id: uuid.UUID
    label: Words
    unit: str
    unit_quantity: Decimal
    price: Decimal | None
    compare_at_price: Decimal | None
    availability: str
    min_quantity: int
    max_quantity: int | None


class VariantOut(VariantPublic, Stamped):
    product_id: uuid.UUID
    is_active: bool
    sort_order: int


class ProductImageIn(In):
    public_id: PublicId
    alt_text: Words
    is_primary: bool = False
    is_stand_in: bool = False
    source_note: Short | None = None
    sort_order: Order = 0


ProductImagePatch = partial(ProductImageIn, drop={"public_id"})


class ProductImagePublic(ImageOut):
    is_primary: bool


class ProductImageOut(ProductImagePublic, AdminOut):
    source_note: str | None
    sort_order: int


class Specification(In):
    label: Words
    value: Words


class ProductIn(In):
    category_id: uuid.UUID
    slug: Slug
    name: Words
    short_description: Words | None = None
    description: LongWords | None = None
    specifications: Annotated[list[Specification], Field(max_length=30)] = []
    is_featured: bool = False
    sort_order: Order = 0


class ProductPatch(partial(ProductIn)):
    status: Status | None = None


class CategoryBrief(Out):
    slug: str
    name: Words


class ProductPublic(Out):
    slug: str
    category: CategoryBrief
    name: Words
    short_description: Words | None
    description: LongWords | None
    specifications: list[Specification]
    is_featured: bool
    variants: list[VariantPublic]
    images: list[ProductImagePublic]


class ProductDetail(ProductPublic):
    related: list[ProductPublic]


class ProductOut(AdminOut):
    category_id: uuid.UUID
    category: CategoryBrief
    slug: str
    name: Words
    short_description: Words | None
    description: LongWords | None
    specifications: list[Specification]
    status: str
    is_featured: bool
    sort_order: int
    variants: list[VariantOut]
    images: list[ProductImageOut]
