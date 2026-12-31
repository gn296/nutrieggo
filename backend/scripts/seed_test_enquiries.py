"""Adds made-up enquiries, so staff can try the dashboard. For local and test databases only.

    python -m scripts.seed_test_enquiries            adds them, once
    python -m scripts.seed_test_enquiries --remove   takes them out again

Every one carries the farm's own number, so pressing Call or WhatsApp by mistake reaches no stranger.
"""
import argparse
import sys
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select

from app.core.config import get_settings
from app.db.session import session_factory
from app.models import Enquiry, Product, Service

MARK = "test@example.com"
PHONE = "+918605069128"
# name, type, about, language, status, hours ago, message
ROWS = [
    ("Test customer 1", "product", "gavran-eggs", "mr", "new", 1, "६ अंड्यांचे ४ पॅक हवे आहेत. उद्या मिळतील का?"),
    ("Test customer 2", "chicks", "day-old-gavran-chicks", "en", "new", 3, "I need 100 day-old chicks in January. What is the total price?"),
    ("Test customer 3", "training", "training", "mr", "new", 9, "पुढचे प्रशिक्षण कधी आहे? दोन जणांना यायचे आहे."),
    ("Test customer 4", "bulk_order", None, "en", "contacted", 27, "Our hotel needs 20 kg of chicken and 10 trays of eggs every week."),
    ("Test customer 5", "service", "farm-planning", "mr", "contacted", 50, "५०० पक्ष्यांची शेड बांधायची आहे. सल्ला हवा आहे."),
    ("Test customer 6", "partnership", None, "en", "contacted", 75, "I have a shop in the town and would like to sell your eggs."),
    ("Test customer 7", "general", None, "mr", "closed", 120, "फार्म पाहायला रविवारी येता येईल का?"),
    ("Test customer 8", "general", None, "en", "spam", 140, "Buy cheap followers today."),
]


def add(db) -> int:
    if db.scalar(select(Enquiry.id).where(Enquiry.email == MARK).limit(1)):
        sys.exit("The test enquiries are already there. Nothing was changed.")
    now = datetime.now(UTC)
    for name, kind, about, language, status, hours, message in ROWS:
        at = now - timedelta(hours=hours)
        model = Service if kind in ("service", "training") else Product
        found = db.scalar(select(model.id).where(model.slug == about)) if about else None
        db.add(Enquiry(
            name=name, type=kind, language=language, status=status, message=message, phone=PHONE, email=MARK,
            city="Gulunche (test)", consent_at=at, created_at=at, closed_at=at if status in ("closed", "spam") else None,
            **({} if not found else {"service_id" if model is Service else "product_id": found})))
    return len(ROWS)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--remove", action="store_true")
    options = parser.parse_args()
    if get_settings().is_production and not options.remove:
        sys.exit("Test enquiries cannot be added in production.")
    with session_factory()() as session:
        done = session.execute(delete(Enquiry).where(Enquiry.email == MARK)).rowcount if options.remove else add(session)
        session.commit()
    print(f"{'Removed' if options.remove else 'Added'} {done} test enquiries.")
