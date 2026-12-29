from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, Response

from app.core.security import Editor, Owner
from app.db.session import Db
from app.models import Enquiry
from app.routers.paging import PageNo, PageSize, Search
from app.schemas.common import Page
from app.schemas.enquiries import EnquiryOut, EnquiryPatch, EnquiryRow, EnquiryStatus, EnquiryType, NoteIn
from app.services import enquiries
from app.services.crud import get, page_of

router = APIRouter(prefix="/enquiries", tags=["Admin: enquiries"])
From = Annotated[date | None, Query(alias="from")]


@router.get("")
def list_enquiries(
    db: Db, admin: Editor, type: EnquiryType | None = None, status: EnquiryStatus | None = None, from_: From = None,
    to: date | None = None, q: Search = None, page: PageNo = 1, page_size: PageSize = 20,
) -> Page[EnquiryRow]:
    return page_of(db, enquiries.find(type, status, from_, to, q), page, page_size)


@router.get("/export.csv", response_class=Response, responses={200: {"content": {"text/csv": {}}}})
def export(
    db: Db, owner: Owner, type: EnquiryType | None = None, status: EnquiryStatus | None = None, from_: From = None,
    to: date | None = None, q: Search = None,
) -> Response:
    text = enquiries.export(db, owner, enquiries.find(type, status, from_, to, q))
    return Response(text, media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": 'attachment; filename="enquiries.csv"'})


@router.get("/{id}")
def read_enquiry(db: Db, admin: Editor, id: UUID) -> EnquiryOut:
    return get(db, Enquiry, id)


@router.patch("/{id}")
def change_enquiry(db: Db, admin: Editor, id: UUID, data: EnquiryPatch) -> EnquiryOut:
    return enquiries.change(db, admin, id, data)


@router.post("/{id}/notes", status_code=201)
def add_note(db: Db, admin: Editor, id: UUID, data: NoteIn) -> EnquiryOut:
    return enquiries.add_note(db, admin, id, data.body)


@router.delete("/{id}", status_code=204)
def erase_enquiry(db: Db, owner: Owner, id: UUID) -> None:
    enquiries.erase(db, owner, id)
