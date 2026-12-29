import uuid
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import Field, StringConstraints

from app.schemas.catalogue import Order, Status
from app.schemas.common import (
    AdminOut, ImageOut, ImageRef, In, LongWords, Out, Phone, PublicId, Short, Slug, WebAddress, Words, partial,
)


# Services
class ServiceIn(In):
    slug: Slug
    name: Words
    summary: LongWords | None = None
    audience: Words | None = None
    description: LongWords | None = None
    image: ImageRef | None = None
    confirmed_by: Short | None = None
    confirmed_on: date | None = None
    sort_order: Order = 0


class ServicePatch(partial(ServiceIn)):
    status: Status | None = None


class ServicePublic(Out):
    slug: str
    name: Words
    summary: LongWords | None
    audience: Words | None
    description: LongWords | None
    image: ImageOut | None


class ServiceOut(ServicePublic, AdminOut):
    status: str
    confirmed_by: str | None
    confirmed_on: date | None
    sort_order: int


# Branches
class BranchIn(In):
    branch_no: Annotated[int, Field(ge=1, le=10_000)]
    name: Words
    address: LongWords | None = None
    district: Short | None = None
    phones: Annotated[list[Phone], Field(max_length=5)] = []
    map_url: WebAddress | None = None
    opened_on: date | None = None
    ownership: Literal["owned", "partner"] | None = None
    sort_order: Order = 0


class BranchPatch(partial(BranchIn)):
    status: Status | None = None


class BranchPublic(Out):
    branch_no: int
    name: Words
    address: LongWords | None
    district: str | None
    phones: list[str]
    map_url: str | None
    opened_on: date | None
    ownership: str | None


class BranchOut(BranchPublic, AdminOut):
    status: str
    sort_order: int


# Testimonials
class TestimonialIn(In):
    customer_name: Short
    place: Short | None = None
    quote: LongWords
    original_language: Literal["en", "mr"] = "mr"
    permission_note: Short | None = None
    permission_on: date | None = None
    sort_order: Order = 0


class TestimonialPatch(partial(TestimonialIn)):
    status: Status | None = None


class TestimonialPublic(Out):
    customer_name: str
    place: str | None
    quote: LongWords
    original_language: str


class TestimonialOut(TestimonialPublic, AdminOut):
    status: str
    permission_note: str | None
    permission_on: date | None
    sort_order: int


# Questions
class FaqIn(In):
    topic: Literal["orders", "eggs", "chicks", "training", "general"]
    question: LongWords
    answer: LongWords
    is_active: bool = True
    sort_order: Order = 0


FaqPatch = partial(FaqIn)


class FaqPublic(Out):
    topic: str
    question: LongWords
    answer: LongWords


class FaqOut(FaqPublic, AdminOut):
    is_active: bool
    sort_order: int


# Training guides and articles
class PostIn(In):
    post_type: Literal["training", "article"]
    slug: Slug
    title: Words
    excerpt: LongWords | None = None
    body: LongWords | None = None
    topic: Short | None = None
    cover: ImageRef | None = None
    reviewed_by: Short | None = None
    reviewed_on: date | None = None


class PostPatch(partial(PostIn)):
    status: Literal["draft", "in_review", "published", "archived"] | None = None


class PostRow(Out):
    post_type: str
    slug: str
    title: Words
    excerpt: LongWords | None
    topic: str | None
    cover: ImageOut | None
    reviewed_by: str | None
    reviewed_on: date | None
    published_at: datetime | None


class PostPublic(PostRow):
    body: LongWords | None


class PostOut(PostPublic, AdminOut):
    status: str


# Gallery
class GalleryCategoryIn(In):
    slug: Slug
    name: Words
    sort_order: Order = 0


GalleryCategoryPatch = partial(GalleryCategoryIn)


class GalleryCategoryPublic(Out):
    slug: str
    name: Words


class GalleryCategoryOut(GalleryCategoryPublic, AdminOut):
    sort_order: int


class GalleryImageIn(In):
    category_id: uuid.UUID
    branch_id: uuid.UUID | None = None
    public_id: PublicId
    caption: Words | None = None
    alt_text: Words
    taken_on: date | None = None
    is_stand_in: bool = False
    source_note: Short | None = None
    is_active: bool = True
    sort_order: Order = 0


GalleryImagePatch = partial(GalleryImageIn, drop={"public_id"})


class GalleryImagePublic(ImageOut):
    category: GalleryCategoryPublic
    caption: Words | None
    taken_on: date | None


class GalleryImageOut(GalleryImagePublic, AdminOut):
    category_id: uuid.UUID
    branch_id: uuid.UUID | None
    source_note: str | None
    is_active: bool
    sort_order: int


# Page sections. Each has a fixed shape, so staff change words and photos but not the layout.
class Text(In):
    title: Words | None = None
    text: LongWords
    missing: bool = False  # true: the text says what the farm still has to supply


class Hero(In):
    title: Words
    text: LongWords
    image: ImageRef


class Farmers(In):
    name: Words
    description: Words
    image: ImageRef


class Point(In):
    title: Words
    text: LongWords


class Why(In):
    title: Words
    image: ImageRef
    points: Annotated[list[Point], Field(min_length=1, max_length=6)]


class Stage(In):
    label: Words
    note: Words
    image: ImageRef
    href: Annotated[str, StringConstraints(pattern=r"^/[a-z0-9/-]*$", max_length=200)]


class Growth(In):
    title: Words
    text: LongWords
    stages: Annotated[list[Stage], Field(min_length=2, max_length=5)]


class Topics(In):
    items: Annotated[list[Words], Field(max_length=30)]


class Photo(In):
    image: ImageRef


PAGES: dict[str, dict[str, type[In]]] = {
    "home": {"hero": Hero, "intro": Text, "farmers": Farmers, "why": Why, "growth": Growth},
    "about": {"lead": Text, "photo": Photo, "intro": Text, "mission": Text, "vision": Text, "start": Text, "raising": Text, "team": Text},
    "services": {"intro": Text},
    "training": {"intro": Text, "topics": Topics},
    "partner": {"photo": Photo, "intro": Text, "terms": Text},
    "privacy": {"collect": Text, "why": Text, "how-long": Text, "other-services": Text, "choices": Text},
    "terms": {"orders": Text, "prices": Text, "delivery": Text},
    "refunds": {"cancelling": Text, "problems": Text, "live-chicks": Text},
}
POLICIES = {"privacy", "terms", "refunds"}


class SectionIn(In):
    content: dict
    is_active: bool = True
    updated_at: datetime | None = None


class SectionPublic(Out):
    section_key: str
    content: dict


class SectionOut(SectionPublic, AdminOut):
    page_key: str
    is_active: bool
    sort_order: int
