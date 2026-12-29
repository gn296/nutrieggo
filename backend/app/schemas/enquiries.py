import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, EmailStr, Field, StringConstraints

from app.schemas.common import In, Out, Phone, Slug, Stamped, Words, refuse

EnquiryType = Literal["general", "product", "bulk_order", "chicks", "service", "training", "partnership"]
EnquiryStatus = Literal["new", "contacted", "closed", "spam"]


def _agreed(value: bool) -> bool:
    if not value:
        raise refuse("consent_needed", "Consent is needed.")
    return value


class EnquiryIn(In):
    type: EnquiryType
    name: Annotated[str, StringConstraints(min_length=2, max_length=100)]
    phone: Phone
    email: Annotated[EmailStr, Field(max_length=254)] | None = None
    city: Annotated[str, StringConstraints(max_length=100)] | None = None
    message: Annotated[str, StringConstraints(min_length=5, max_length=2000)]
    product_slug: Slug | None = None
    service_slug: Slug | None = None
    language: Literal["en", "mr"] = "en"
    consent: Annotated[bool, AfterValidator(_agreed)]
    turnstile_token: Annotated[str, StringConstraints(max_length=2048)] = ""
    website: Annotated[str, StringConstraints(max_length=500)] = ""  # hidden trap field


class EnquiryReceipt(Out):
    reference: str


class AdminBrief(Out):
    id: uuid.UUID
    display_name: str


class ItemBrief(Out):
    slug: str
    name: Words


class NoteIn(In):
    body: Annotated[str, StringConstraints(min_length=1, max_length=2000)]


class NoteOut(Out):
    id: uuid.UUID
    body: str
    created_at: datetime
    admin: AdminBrief


class EnquiryRow(Stamped):
    id: uuid.UUID
    reference: str
    type: str
    name: str
    phone: str
    city: str | None
    status: str
    language: str
    email_sent_at: datetime | None
    assignee: AdminBrief | None


class EnquiryOut(EnquiryRow):
    email: str | None
    message: str
    product: ItemBrief | None
    service: ItemBrief | None
    consent_at: datetime
    closed_at: datetime | None
    notes: list[NoteOut]


class EnquiryPatch(In):
    updated_at: datetime
    status: EnquiryStatus | None = None
    assigned_to: uuid.UUID | None = None
