"""Loads the starting content into an empty database.

    python -m scripts.seed               everything starts as a draft, for staff to check
    python -m scripts.seed --publish     shows it straight away. For local work only

The content is temporary: prices and text from the three old sites, test text and products, and licensed
stand-in photos. Invented items say "test" in both languages. Customer testimonials are never invented.
"""
import argparse
import json
import sys
from datetime import UTC, date, datetime
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import session_factory
from app.models import (
    BlogPost, Branch, Category, Faq, GalleryCategory, GalleryImage, PageSection, Product, ProductImage, ProductVariant,
    Service, WebsiteSetting,
)
from app.schemas.admin import SETTINGS
from app.schemas.catalogue import VariantIn
from app.schemas.content import PAGES
from app.services.crud import plain

SAMPLE = "Sample content, not confirmed by the farm"


def seed(db: Session, publish: bool) -> None:
    data = json.loads(Path(__file__).with_name("seed_data.json").read_text("utf-8"))
    shown = "active" if publish else "draft"
    unconfirmed = {"confirmed_by": SAMPLE, "confirmed_on": date.today()} if publish else {}
    unreviewed = {"reviewed_by": SAMPLE, "reviewed_on": date.today(), "published_at": datetime.now(UTC)} if publish else {}

    categories = {c["slug"]: Category(**c, sort_order=i) for i, c in enumerate(data["categories"])}
    albums = {c["slug"]: GalleryCategory(**c, sort_order=i) for i, c in enumerate(data["gallery_categories"])}
    db.add_all([*categories.values(), *albums.values()])

    for i, item in enumerate(data["products"]):
        product = Product(
            **{k: v for k, v in item.items() if k not in ("category", "variants", "images")},
            category=categories[item["category"]], status=shown, sort_order=i)
        product.variants = [
            ProductVariant(**plain(VariantIn(**v)) | {"sort_order": n}) for n, v in enumerate(item["variants"])]
        product.images = [
            ProductImage(**image, is_primary=n == 0, sort_order=n) for n, image in enumerate(item["images"])]
        db.add(product)

    db.add_all(Service(**s, status=shown, sort_order=i, **unconfirmed) for i, s in enumerate(data["services"]))
    db.add_all(
        GalleryImage(**{k: v for k, v in g.items() if k != "category"}, category=albums[g["category"]],
                     is_active=publish, sort_order=i) for i, g in enumerate(data["gallery"]))
    db.add_all(Faq(**f, is_active=publish, sort_order=i) for i, f in enumerate(data["faqs"]))
    db.add_all(BlogPost(**p, status="published" if publish else "draft", **unreviewed) for p in data["posts"])

    db.add_all(Branch(**b, status=shown, sort_order=i) for i, b in enumerate(data["branches"]))

    for page, parts in data["pages"].items():
        for i, (key, shape) in enumerate(PAGES[page].items()):
            db.add(PageSection(page_key=page, section_key=key, sort_order=i, content=plain(shape(**parts[key]))))
    for key, value in data["settings"].items():
        shape, is_public = SETTINGS[key]
        db.add(WebsiteSetting(key=key, value=plain(shape.validate_python(value)), is_public=is_public))
    db.commit()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--publish", action="store_true")
    options = parser.parse_args()
    if options.publish and get_settings().is_production:
        sys.exit("Temporary content cannot be published in production.")
    with session_factory()() as session:
        if session.scalar(select(Category.id).limit(1)):
            sys.exit("The database already holds content. Nothing was changed.")
        seed(session, options.publish)
    print("Loaded, and shown on the site." if options.publish else "Loaded as drafts.")
