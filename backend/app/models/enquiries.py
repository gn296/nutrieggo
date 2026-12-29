import uuid
from datetime import datetime

from sqlalchemy import BigInteger, ForeignKey, Identity, Index, Text, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.admin import Admin
from app.models.base import Base, Created, Id, Stamps, one_of
from app.models.catalogue import Product
from app.models.content import Service

ENQUIRY_TYPES = ("general", "product", "bulk_order", "chicks", "service", "training", "partnership")
ENQUIRY_STATUSES = ("new", "contacted", "closed", "spam")


class Enquiry(Id, Stamps, Base):
    __tablename__ = "enquiries"
    __table_args__ = (
        one_of("type", *ENQUIRY_TYPES), one_of("status", *ENQUIRY_STATUSES), one_of("language", "en", "mr"),
        Index("ix_enquiries_status_created", "status", text("created_at DESC")),
        Index("ix_enquiries_type_created", "type", text("created_at DESC")),
        Index("ix_enquiries_phone", "phone"),
    )

    reference_no: Mapped[int] = mapped_column(BigInteger, Identity(always=True), unique=True)
    type: Mapped[str] = mapped_column(Text)
    name: Mapped[str] = mapped_column(Text)
    phone: Mapped[str] = mapped_column(Text)
    email: Mapped[str | None] = mapped_column(Text)
    city: Mapped[str | None] = mapped_column(Text)
    message: Mapped[str] = mapped_column(Text)
    product_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("products.id", ondelete="SET NULL"))
    service_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("services.id", ondelete="SET NULL"))
    language: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, server_default="new")
    assigned_to: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("admins.id", ondelete="SET NULL"))
    consent_at: Mapped[datetime]
    closed_at: Mapped[datetime | None]
    email_sent_at: Mapped[datetime | None]
    erased_at: Mapped[datetime | None]  # personal details removed after the keeping period

    product: Mapped[Product | None] = relationship()
    service: Mapped[Service | None] = relationship()
    assignee: Mapped[Admin | None] = relationship()
    notes: Mapped[list["EnquiryNote"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True, order_by="EnquiryNote.created_at")

    @property
    def reference(self) -> str:
        return f"NE-{self.reference_no:06d}"


class EnquiryNote(Id, Created, Base):
    __tablename__ = "enquiry_notes"
    __table_args__ = (Index("ix_enquiry_notes_enquiry", "enquiry_id", "created_at"),)

    enquiry_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("enquiries.id", ondelete="CASCADE"))
    admin_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("admins.id", ondelete="RESTRICT"))
    body: Mapped[str] = mapped_column(Text)
    admin: Mapped[Admin] = relationship()
