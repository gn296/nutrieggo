import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import EmailStr, Field, StringConstraints, TypeAdapter

from app.schemas.common import AdminOut, In, LongWords, Out, Phone, Short, WebAddress, Words
from app.schemas.enquiries import AdminBrief, EnquiryRow

Role = Literal["owner", "editor"]


class Profile(AdminOut):
    email: str
    display_name: str
    role: str
    is_active: bool
    last_login_at: datetime | None


class ProfilePatch(In):
    display_name: Short


class AdminIn(In):
    email: Annotated[EmailStr, Field(max_length=254)]
    display_name: Short
    role: Role


class AdminPatch(In):
    updated_at: datetime
    display_name: Short | None = None
    role: Role | None = None
    is_active: bool | None = None


# Settings: one checked shape for each key
class Business(In):
    legal_name: Short
    map_lat: Annotated[float, Field(ge=-90, le=90)] | None = None
    map_lng: Annotated[float, Field(ge=-180, le=180)] | None = None


class SocialLink(In):
    name: Short
    url: WebAddress


class Seo(In):
    title: Words
    description: LongWords


class ContentStatus(In):
    temporary: bool


Fssai = Annotated[str, StringConstraints(pattern=r"^[0-9]{14}$")]
SETTINGS: dict[str, tuple[TypeAdapter, bool]] = {  # key: (shape, public)
    "business": (TypeAdapter(Business), True),
    "phones": (TypeAdapter(Annotated[list[Phone], Field(min_length=1, max_length=5)]), True),
    "whatsapp": (TypeAdapter(Phone), True),
    "email": (TypeAdapter(EmailStr), True),
    "address": (TypeAdapter(LongWords), True),
    "hours": (TypeAdapter(LongWords), True),
    "social_links": (TypeAdapter(Annotated[list[SocialLink], Field(max_length=10)]), True),
    "fssai": (TypeAdapter(Fssai | None), True),
    "seo_defaults": (TypeAdapter(Seo), True),
    "content_status": (TypeAdapter(ContentStatus), True),
    "notification_email": (TypeAdapter(EmailStr), False),
}


class SettingIn(In):
    value: Any
    updated_at: datetime | None = None


class SettingOut(Out):
    key: str
    value: Any
    is_public: bool
    updated_at: datetime


class UploadRequest(In):
    kind: Literal["products", "gallery", "content"]


class UploadPermit(Out):
    upload_url: str
    fields: dict[str, str]
    max_bytes: int
    expires_at: datetime


class PublishOut(Out):
    id: uuid.UUID
    status: str
    change_count: int
    error: str | None
    created_at: datetime
    finished_at: datetime | None
    admin: AdminBrief


class AuditOut(Out):
    id: uuid.UUID
    action: str
    entity: str
    entity_id: str
    changed_fields: list[str]
    created_at: datetime
    admin: AdminBrief


class PublishState(Out):
    unpublished: int
    changes: list[AuditOut]  # the newest 30 that are not live yet
    items: list[PublishOut]


class Attention(Out):
    products_without_photo: int
    stand_in_photos: int
    missing_marathi: int
    unsent_notices: int
    sample_content: bool


class Dashboard(Out):
    products_total: int
    products_active: int
    enquiries_total: int
    enquiries_new: int
    latest_enquiries: list[EnquiryRow]
    attention: Attention
    unpublished: int
