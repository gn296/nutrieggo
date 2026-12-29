from datetime import UTC, datetime, timedelta

import pytest
from conftest import signed_in
from sqlalchemy import select

from app.models import Enquiry
from app.services.enquiries import erase_old

URL, ADMIN = "/api/v1/enquiries", "/api/v1/admin/enquiries"
GOOD = {"type": "bulk_order", "name": "Test Customer", "phone": "098765 43210", "email": None, "city": "Rahuri",
        "message": "Need 10 trays every week.", "product_slug": "gavran-eggs", "language": "mr", "consent": True,
        "turnstile_token": "t", "website": ""}


def notify(owner):
    owner.put("/api/v1/admin/settings/notification_email", json={"value": "team@example.com"})


def test_saved_and_notice_sent(client, owner, content, outside, db):
    notify(owner)
    r = client.post(URL, json=GOOD | {"email": "c@example.com"})
    assert (r.status_code, r.json()) == (201, {"reference": "NE-000001"})
    saved = db.scalar(select(Enquiry))
    assert saved.phone == "+919876543210" and saved.product.slug == "gavran-eggs" and saved.email_sent_at
    mail = outside.to("api.brevo.com")[0].json
    assert mail["to"] == [{"email": "team@example.com"}] and mail["replyTo"] == {"email": "c@example.com"}
    assert "htmlContent" not in mail and "10 trays" in mail["textContent"]


def test_mail_failure_keeps_the_enquiry(client, owner, outside, db):
    notify(owner)
    outside.mail_status = 500
    assert client.post(URL, json=GOOD).status_code == 201
    outside.down.add("api.brevo.com")
    assert client.post(URL, json=GOOD).status_code == 201
    assert [e.email_sent_at for e in db.scalars(select(Enquiry))] == [None, None]
    assert owner.get("/api/v1/admin/dashboard").json()["attention"]["unsent_notices"] == 2


@pytest.mark.parametrize("change,field,code", [
    ({"phone": "12345"}, "phone", "invalid_phone"), ({"phone": "5876543210"}, "phone", "invalid_phone"),
    ({"phone": "९८७६५४३२१०"}, "phone", "invalid_phone"),
    ({"name": " A "}, "name", "string_too_short"), ({"message": "Hi"}, "message", "string_too_short"),
    ({"message": "x" * 2001}, "message", "string_too_long"), ({"consent": False}, "consent", "consent_needed"),
    ({"email": "nope"}, "email", "value_error"), ({"type": "other"}, "type", "literal_error"),
    ({"role": "owner"}, "role", "extra_forbidden"),
])
def test_rules(client, db, change, field, code):
    r = client.post(URL, json=GOOD | change)
    assert r.status_code == 422 and r.json()["error"]["fields"] == {field: code}
    assert db.scalar(select(Enquiry)) is None


def test_trap_field(client, db, outside):
    r = client.post(URL, json=GOOD | {"website": "http://spam"})
    assert r.status_code == 201 and r.json()["reference"].startswith("NE-")
    assert db.scalar(select(Enquiry)) is None and not outside.calls


def test_robot_check(client, db, outside):
    assert client.post(URL, json=GOOD | {"turnstile_token": ""}).status_code == 422
    outside.human = {"success": False, "error-codes": ["invalid-input-response"]}
    assert client.post(URL, json=GOOD).status_code == 422
    outside.human = {"success": False, "error-codes": ["invalid-input-secret"]}
    assert client.post(URL, json=GOOD).status_code == 503
    outside.down.add("challenges.cloudflare.com")
    assert client.post(URL, json=GOOD).status_code == 503
    assert db.scalar(select(Enquiry)) is None


def test_limit_cannot_be_dodged(client):
    codes = [client.post(URL, json=GOOD, headers={
        "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": f"9.9.9.{i}"}).status_code for i in range(6)]
    assert codes == [201] * 5 + [429]
    r = client.post(URL, json=GOOD, headers={"cf-connecting-ip": "1.1.1.1"})
    assert 0 < int(r.headers["retry-after"]) <= 601
    assert client.post(URL, json=GOOD, headers={"cf-connecting-ip": "2.2.2.2"}).status_code == 201


def test_unpublished_product_is_not_revealed(client, content, db):
    from app.models import Product
    db.scalar(select(Product).where(Product.slug == "gavran-eggs")).status = "draft"
    db.commit()
    assert client.post(URL, json=GOOD).status_code == 201
    assert db.scalar(select(Enquiry)).product_id is None


def test_admin_work(client, editor, owner):
    client.post(URL, json=GOOD | {"name": "=1+1", "message": "<script>alert(1)</script>"})
    client.post(URL, json=GOOD | {"name": "राजेश पाटील", "type": "chicks"})
    assert editor.get(ADMIN, params={"type": "chicks"}).json()["total"] == 1
    for q in ("राजेश", "NE-000002", "98765 43210"):
        assert editor.get(ADMIN, params={"q": q}).json()["items"][0]["name"] == "राजेश पाटील"
    assert editor.get(ADMIN, params={"q": "%"}).json()["total"] == 0
    today = (datetime.now(UTC) + timedelta(hours=5.5)).date()
    assert editor.get(ADMIN, params={"from": today, "to": today}).json()["total"] == 2
    assert editor.get(ADMIN, params={"to": today - timedelta(days=1)}).json()["total"] == 0

    row = editor.get(ADMIN).json()["items"][1]
    url = f"{ADMIN}/{row['id']}"
    assert editor.post(f"{url}/notes", json={"body": "Wants 200 in February"}).json()["notes"][0]["admin"]["display_name"] == "Editor"
    seen = editor.get(url).json()
    assert seen["message"] == "<script>alert(1)</script>"
    done = editor.patch(url, json={"updated_at": seen["updated_at"], "status": "closed", "assigned_to": editor.id})
    assert done.json()["closed_at"] and done.json()["assignee"]["display_name"] == "Editor"
    assert editor.patch(url, json={"updated_at": seen["updated_at"], "status": "new"}).status_code == 409
    again = editor.patch(url, json={"updated_at": done.json()["updated_at"], "status": "new"})
    assert again.json()["closed_at"] is None

    file = owner.get(f"{ADMIN}/export.csv", params={"type": "bulk_order"})
    assert "'=1+1" in file.text and "राजेश" not in file.text and file.text.startswith("\ufeff")
    assert owner.delete(url).status_code == 204 and owner.get(url).status_code == 404
    actions = [a["action"] for a in owner.get("/api/v1/admin/audit-log").json()["items"]]
    assert actions[:2] == ["erase", "export"]


def test_inactive_person_cannot_be_assigned(client, editor, db):
    gone = signed_in(db, "editor", uid="gone", is_active=False)
    client.post(URL, json=GOOD)
    row = editor.get(ADMIN).json()["items"][0]
    r = editor.patch(f"{ADMIN}/{row['id']}", json={"updated_at": row["updated_at"], "assigned_to": gone.id})
    assert r.status_code == 422


def test_old_details_are_erased(client, editor, db):
    for _ in range(3):
        client.post(URL, json=GOOD)
    old, recent, still_open = db.scalars(select(Enquiry).order_by(Enquiry.reference_no)).all()
    editor.post(f"{ADMIN}/{old.id}/notes", json={"body": "Private note"})
    old.status = recent.status = "closed"
    old.closed_at = datetime.now(UTC) - timedelta(days=370)
    recent.closed_at = datetime.now(UTC) - timedelta(days=300)
    db.commit()
    assert erase_old(db) == 1 and erase_old(db) == 0
    db.expire_all()
    assert (old.name, old.phone, old.email, old.city, old.message, old.notes) == ("Erased", "", None, None, "Erased", [])
    assert recent.name == still_open.name == "Test Customer"
