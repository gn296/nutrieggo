import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, ForeignKey, Index, Text, text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, Created, Id, Stamps, one_of


class Admin(Id, Stamps, Base):
    __tablename__ = "admins"
    __table_args__ = (one_of("role", "owner", "editor"), CheckConstraint("email = lower(email)", name="email_lower"))

    firebase_uid: Mapped[str] = mapped_column(Text, unique=True)
    email: Mapped[str] = mapped_column(Text, unique=True)
    display_name: Mapped[str] = mapped_column(Text)
    role: Mapped[str] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(server_default=text("true"))
    last_login_at: Mapped[datetime | None]


class WebsiteSetting(Stamps, Base):
    __tablename__ = "website_settings"

    key: Mapped[str] = mapped_column(Text, primary_key=True)
    value: Mapped[object] = mapped_column(JSONB)
    is_public: Mapped[bool] = mapped_column(server_default=text("false"))
    updated_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("admins.id", ondelete="SET NULL"))


class PublishEvent(Id, Stamps, Base):
    __tablename__ = "publish_events"
    __table_args__ = (one_of("status", "requested", "failed", "live"),)

    admin_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("admins.id", ondelete="RESTRICT"))
    status: Mapped[str] = mapped_column(Text, server_default="requested")
    change_count: Mapped[int]
    error: Mapped[str | None] = mapped_column(Text)
    content_read_at: Mapped[datetime | None]  # when the live build read the content
    finished_at: Mapped[datetime | None]
    admin: Mapped[Admin] = relationship()


class AuditLog(Id, Created, Base):
    __tablename__ = "audit_log"
    __table_args__ = (Index("ix_audit_log_created_at", text("created_at DESC")),)

    admin_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("admins.id", ondelete="RESTRICT"))
    action: Mapped[str] = mapped_column(Text)
    entity: Mapped[str] = mapped_column(Text)
    entity_id: Mapped[str] = mapped_column(Text)
    changed_fields: Mapped[list[str]] = mapped_column(ARRAY(Text), server_default="{}")
    affects_site: Mapped[bool] = mapped_column(server_default=text("false"))
    admin: Mapped[Admin] = relationship()
