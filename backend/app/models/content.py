import uuid
from datetime import date, datetime

from sqlalchemy import CheckConstraint, ForeignKey, Index, Text, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import (
    Base, Id, Sorted, Stamps, has_english, has_english_or_empty, one_of, slug_check,
)

STATUSES = ("draft", "active", "archived")


class Service(Id, Sorted, Stamps, Base):
    __tablename__ = "services"
    __table_args__ = (
        slug_check(), *has_english("name"), *has_english_or_empty("summary", "audience", "description"),
        one_of("status", *STATUSES),
        CheckConstraint("status <> 'active' OR (confirmed_by IS NOT NULL AND confirmed_on IS NOT NULL)", name="confirmed"),
    )

    slug: Mapped[str] = mapped_column(Text, unique=True)
    name: Mapped[dict]
    summary: Mapped[dict | None]
    audience: Mapped[dict | None]
    description: Mapped[dict | None]
    image: Mapped[dict | None]
    status: Mapped[str] = mapped_column(Text, server_default="draft")
    confirmed_by: Mapped[str | None] = mapped_column(Text)
    confirmed_on: Mapped[date | None]


class GalleryCategory(Id, Sorted, Stamps, Base):
    __tablename__ = "gallery_categories"
    __table_args__ = (slug_check(), *has_english("name"))

    slug: Mapped[str] = mapped_column(Text, unique=True)
    name: Mapped[dict]


class Branch(Id, Sorted, Stamps, Base):
    __tablename__ = "branches"
    __table_args__ = (
        *has_english("name"), *has_english_or_empty("address"),
        one_of("ownership", "owned", "partner"), one_of("status", *STATUSES),
    )

    branch_no: Mapped[int] = mapped_column(unique=True)
    name: Mapped[dict]
    address: Mapped[dict | None]
    district: Mapped[str | None] = mapped_column(Text)
    phones: Mapped[list[str]] = mapped_column(ARRAY(Text), server_default="{}")
    map_url: Mapped[str | None] = mapped_column(Text)
    opened_on: Mapped[date | None]
    ownership: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, server_default="draft")


class GalleryImage(Id, Sorted, Stamps, Base):
    __tablename__ = "gallery_images"
    __table_args__ = (
        *has_english("alt_text"), *has_english_or_empty("caption"),
        Index("ix_gallery_images_category", "category_id", "is_active", "sort_order"),
    )

    category_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("gallery_categories.id", ondelete="RESTRICT"))
    branch_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("branches.id", ondelete="SET NULL"))
    public_id: Mapped[str] = mapped_column(Text, unique=True)
    width: Mapped[int]
    height: Mapped[int]
    caption: Mapped[dict | None]
    alt_text: Mapped[dict]
    taken_on: Mapped[date | None]
    is_stand_in: Mapped[bool] = mapped_column(server_default=text("false"))
    source_note: Mapped[str | None] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(server_default=text("true"))
    category: Mapped[GalleryCategory] = relationship()


class Testimonial(Id, Sorted, Stamps, Base):
    __tablename__ = "testimonials"
    __table_args__ = (
        *has_english("quote"), one_of("status", *STATUSES),
        CheckConstraint("status <> 'active' OR (permission_note IS NOT NULL AND permission_on IS NOT NULL)", name="permission"),
    )

    customer_name: Mapped[str] = mapped_column(Text)
    place: Mapped[str | None] = mapped_column(Text)
    quote: Mapped[dict]
    original_language: Mapped[str] = mapped_column(Text, server_default="mr")
    permission_note: Mapped[str | None] = mapped_column(Text)
    permission_on: Mapped[date | None]
    status: Mapped[str] = mapped_column(Text, server_default="draft")


class Faq(Id, Sorted, Stamps, Base):
    __tablename__ = "faqs"
    __table_args__ = (
        *has_english("question", "answer"), one_of("topic", "orders", "eggs", "chicks", "training", "general"),
    )

    topic: Mapped[str] = mapped_column(Text)
    question: Mapped[dict]
    answer: Mapped[dict]
    is_active: Mapped[bool] = mapped_column(server_default=text("true"))


class BlogPost(Id, Stamps, Base):
    """Training guides and blog articles."""
    __tablename__ = "blog_posts"
    __table_args__ = (
        slug_check(), *has_english("title"), *has_english_or_empty("excerpt", "body"),
        one_of("post_type", "training", "article"), one_of("status", "draft", "in_review", "published", "archived"),
        CheckConstraint("status <> 'published' OR post_type <> 'training' "
                        "OR (reviewed_by IS NOT NULL AND reviewed_on IS NOT NULL)", name="reviewed"),
        Index("ix_blog_posts_type_status", "post_type", "status", text("published_at DESC")),
    )

    post_type: Mapped[str] = mapped_column(Text)
    slug: Mapped[str] = mapped_column(Text, unique=True)
    title: Mapped[dict]
    excerpt: Mapped[dict | None]
    body: Mapped[dict | None]
    topic: Mapped[str | None] = mapped_column(Text)
    cover: Mapped[dict | None]
    status: Mapped[str] = mapped_column(Text, server_default="draft")
    reviewed_by: Mapped[str | None] = mapped_column(Text)
    reviewed_on: Mapped[date | None]
    published_at: Mapped[datetime | None]


class PageSection(Id, Sorted, Stamps, Base):
    __tablename__ = "page_sections"
    __table_args__ = (UniqueConstraint("page_key", "section_key"),)

    page_key: Mapped[str] = mapped_column(Text)
    section_key: Mapped[str] = mapped_column(Text)
    content: Mapped[dict]
    is_active: Mapped[bool] = mapped_column(server_default=text("true"))
