import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, MetaData, func, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention={
        "ix": "ix_%(column_0_N_label)s", "uq": "uq_%(table_name)s_%(column_0_N_name)s",
        "ck": "ck_%(table_name)s_%(constraint_name)s", "fk": "fk_%(table_name)s_%(column_0_name)s",
        "pk": "pk_%(table_name)s",
    })
    type_annotation_map = {dict: JSONB(none_as_null=True), list: JSONB(none_as_null=True), datetime: DateTime(timezone=True)}


class Id:
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())


class Created:
    created_at: Mapped[datetime] = mapped_column(server_default=func.clock_timestamp())


class Stamps(Created):
    # clock_timestamp, not now(): two saves in one transaction still differ.
    updated_at: Mapped[datetime] = mapped_column(server_default=func.clock_timestamp(), onupdate=func.clock_timestamp())


class Sorted:
    sort_order: Mapped[int] = mapped_column(server_default=text("0"))


def one_of(column: str, *values: str) -> CheckConstraint:
    listed = ", ".join(f"'{v}'" for v in values)
    return CheckConstraint(f"{column} IN ({listed})", name=f"{column}_known")


def has_english(*columns: str) -> list[CheckConstraint]:
    """Translated text must always hold English, which is shown when another language is missing."""
    return [CheckConstraint(f"coalesce({c} ->> 'en', '') <> ''", name=f"{c}_english") for c in columns]


def has_english_or_empty(*columns: str) -> list[CheckConstraint]:
    return [CheckConstraint(f"{c} IS NULL OR coalesce({c} ->> 'en', '') <> ''", name=f"{c}_english") for c in columns]


def slug_check() -> CheckConstraint:
    return CheckConstraint("slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'", name="slug_format")
