import re
import uuid
from datetime import datetime
from typing import Annotated, Generic, TypeVar
from urllib.parse import urlsplit

from pydantic import AfterValidator, BaseModel, ConfigDict, StringConstraints, create_model
from pydantic_core import PydanticCustomError


class In(BaseModel):
    """Input. Unknown fields are refused, so a typing mistake cannot pass silently."""
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


def refuse(code: str, message: str = "Not valid.") -> PydanticCustomError:
    return PydanticCustomError(code, message)


Short = Annotated[str, StringConstraints(min_length=1, max_length=200)]
Long = Annotated[str, StringConstraints(min_length=1, max_length=20_000)]
Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$", max_length=100)]
PublicId = Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*$", max_length=200)]


class Words(In):
    """Text in each language. English is required, Marathi may follow later."""
    en: Short
    mr: Short | None = None


class LongWords(In):
    en: Long
    mr: Long | None = None


def _phone(value: str) -> str:
    digits = re.sub(r"[\s()-]", "", value)
    digits = re.sub(r"^(\+91|0091|91(?=\d{10}$)|0)", "", digits)
    if not re.fullmatch(r"[6-9][0-9]{9}", digits):
        raise refuse("invalid_phone", "Not an Indian mobile number.")
    return "+91" + digits


def _web_address(value: str) -> str:
    if urlsplit(value).scheme != "https" or not urlsplit(value).hostname:
        raise refuse("invalid_address", "Must start with https://")
    return value


Phone = Annotated[str, StringConstraints(max_length=30), AfterValidator(_phone)]
WebAddress = Annotated[str, StringConstraints(max_length=500), AfterValidator(_web_address)]


class ImageRef(In):
    """A photo inside a page, service, category or post. The size is filled in by the API."""
    public_id: PublicId
    alt_text: Words
    width: int = 0
    height: int = 0
    is_stand_in: bool = False


class ImageOut(Out):
    public_id: str
    width: int
    height: int
    alt_text: Words
    is_stand_in: bool


T = TypeVar("T")


class Page(BaseModel, Generic[T]):
    items: list[T]
    page: int
    page_size: int
    total: int


class Stamped(Out):
    created_at: datetime
    updated_at: datetime


class AdminOut(Stamped):
    id: uuid.UUID


def partial(model: type[In], drop: set[str] = frozenset()) -> type[In]:
    """The PATCH version of a create schema: every field optional, plus the version being edited."""
    fields = {}
    for name, info in model.model_fields.items():
        if name not in drop:
            kind = Annotated[(info.annotation, *info.metadata)] if info.metadata else info.annotation
            fields[name] = (kind | None, None)
    return create_model(model.__name__.replace("In", "") + "Patch", __base__=In, updated_at=(datetime, ...), **fields)
