import csv
import io
import logging
import random
from datetime import UTC, date, datetime, time, timedelta, timezone
from uuid import UUID

from sqlalchemy import or_, select, update
from sqlalchemy.orm import Session, joinedload

from app.core.errors import invalid
from app.db.session import session_factory
from app.integrations import brevo, turnstile
from app.models import Admin, Enquiry, EnquiryNote, Product, Service, WebsiteSetting
from app.schemas.enquiries import EnquiryIn, EnquiryPatch
from app.services.crud import get, record, refuse_if_outdated

log = logging.getLogger("snf")
INDIA = timezone(timedelta(hours=5, minutes=30))
FINISHED = ("closed", "spam")


def receive(db: Session, data: EnquiryIn, ip: str) -> tuple[str, UUID | None]:
    """Saves an enquiry. Returns its reference, and its ID when there is a notice to send."""
    if data.website:  # only a robot fills the hidden field. It gets a normal looking answer
        return f"NE-{random.randint(100, 9999):06d}", None
    turnstile.check(data.turnstile_token, ip)
    # Only published items, so that drafts cannot be discovered here.
    product_id = data.product_slug and db.scalar(
        select(Product.id).where(Product.slug == data.product_slug, Product.status == "active"))
    service_id = data.service_slug and db.scalar(
        select(Service.id).where(Service.slug == data.service_slug, Service.status == "active"))
    saved = Enquiry(
        **data.model_dump(include={"type", "name", "phone", "email", "message", "language"}),
        city=data.city or None, product_id=product_id, service_id=service_id, consent_at=datetime.now(UTC))
    db.add(saved)
    db.commit()
    return saved.reference, saved.id


def send_notice(enquiry_id: UUID) -> None:
    """Runs after the visitor has their answer. If it fails, the enquiry is still in the dashboard."""
    try:
        with session_factory()() as db:
            enquiry = db.get(Enquiry, enquiry_id)
            to = db.get(WebsiteSetting, "notification_email")
            if not enquiry or not to:
                return
            about = enquiry.product or enquiry.service
            lines = [
                f"Reference: {enquiry.reference}", f"Type: {enquiry.type}", f"Name: {enquiry.name}",
                f"Phone: {enquiry.phone}", f"Email: {enquiry.email or '-'}", f"Town: {enquiry.city or '-'}",
                f"About: {about.name['en'] if about else '-'}", f"Language: {enquiry.language}", "", enquiry.message,
            ]
            if brevo.send(to.value, f"New enquiry {enquiry.reference}", "\n".join(lines), enquiry.email):
                db.execute(update(Enquiry).where(Enquiry.id == enquiry_id).values(  # not an edit by staff
                    email_sent_at=datetime.now(UTC), updated_at=Enquiry.updated_at))
                db.commit()
            else:
                log.warning("enquiry notice not sent", extra={"reference": enquiry.reference})
    except Exception:
        log.exception("enquiry notice failed")


def find(type: str | None, status: str | None, from_: date | None, to: date | None, q: str | None):
    query = select(Enquiry).options(joinedload(Enquiry.assignee)).order_by(Enquiry.created_at.desc())
    if type:
        query = query.where(Enquiry.type == type)
    if status:
        query = query.where(Enquiry.status == status)
    if from_:  # days are counted in Indian time
        query = query.where(Enquiry.created_at >= datetime.combine(from_, time(), INDIA))
    if to:
        query = query.where(Enquiry.created_at < datetime.combine(to, time(), INDIA) + timedelta(days=1))
    if q:
        options = [Enquiry.name.icontains(q, autoescape=True)]
        digits = "".join(c for c in q if c in "0123456789")
        if len(digits) >= 4:
            options.append(Enquiry.phone.contains(digits[-10:]))
        number = q.strip().upper().removeprefix("NE-")
        if number.isascii() and number.isdigit() and len(number) < 18:
            options.append(Enquiry.reference_no == int(number))
        query = query.where(or_(*options))
    return query


def change(db: Session, admin: Admin, id: UUID, data: EnquiryPatch) -> Enquiry:
    enquiry = get(db, Enquiry, id, lock=True)
    refuse_if_outdated(enquiry, data.updated_at)
    changed = data.model_fields_set - {"updated_at"}
    if "status" in changed:
        if data.status is None:
            raise invalid(status="required")
        if data.status in FINISHED and enquiry.status not in FINISHED:
            enquiry.closed_at = datetime.now(UTC)
        elif data.status not in FINISHED:
            enquiry.closed_at = None
        enquiry.status = data.status
    if "assigned_to" in changed:
        person = data.assigned_to and db.get(Admin, data.assigned_to)
        if data.assigned_to and not (person and person.is_active):
            raise invalid(assigned_to="not_an_active_person")
        enquiry.assigned_to = data.assigned_to
    record(db, admin, "update", "enquiry", id, changed, affects_site=False)
    db.commit()
    db.refresh(enquiry)
    return enquiry


def add_note(db: Session, admin: Admin, id: UUID, body: str) -> Enquiry:
    get(db, Enquiry, id)
    db.add(EnquiryNote(enquiry_id=id, admin_id=admin.id, body=body))
    record(db, admin, "note", "enquiry", id, affects_site=False)
    db.commit()
    return get(db, Enquiry, id)


def erase(db: Session, admin: Admin, id: UUID) -> None:
    db.delete(get(db, Enquiry, id, lock=True))
    record(db, admin, "erase", "enquiry", id, affects_site=False)
    db.commit()


def erase_old(db: Session, months: int = 12) -> int:
    """Removes personal details from enquiries that were finished long ago. The row stays for counting."""
    before = datetime.now(UTC) - timedelta(days=round(months * 30.44))
    old = db.scalars(select(Enquiry).where(Enquiry.closed_at < before, Enquiry.erased_at.is_(None))).all()
    for enquiry in old:
        enquiry.name, enquiry.phone, enquiry.message = "Erased", "", "Erased"
        enquiry.email = enquiry.city = None
        enquiry.notes.clear()
        enquiry.erased_at = datetime.now(UTC)
    db.commit()
    return len(old)


def _safe(value) -> str:
    """Stops a spreadsheet from running text that a visitor typed."""
    text = "" if value is None else str(value)
    return "'" + text if text.lstrip()[:1] in ("=", "+", "-", "@") or text[:1] in ("\t", "\r") else text


def export(db: Session, admin: Admin, query) -> str:
    record(db, admin, "export", "enquiry", "list", affects_site=False)
    db.commit()
    rows = db.scalars(query.options(joinedload(Enquiry.product), joinedload(Enquiry.service)).limit(10_000)).all()
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["Reference", "Received (India)", "Type", "Status", "Name", "Phone", "Email", "Town", "About",
                     "Message", "Assigned to"])
    for e in rows:
        about = e.product or e.service
        writer.writerow(map(_safe, [
            e.reference, e.created_at.astimezone(INDIA).strftime("%Y-%m-%d %H:%M"), e.type, e.status, e.name, e.phone,
            e.email, e.city, about.name["en"] if about else "", e.message, e.assignee.display_name if e.assignee else ""]))
    return "\ufeff" + out.getvalue()  # the mark tells Excel that the file holds Marathi

