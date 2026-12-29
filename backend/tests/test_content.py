from datetime import UTC, date, datetime, timedelta

import pytest
from conftest import words
from sqlalchemy import select, update

from app.models import Category, Product, PublishEvent
from scripts.seed import seed

A = "/api/v1/admin"
SERVICE = {"slug": "training", "name": words("Training")}
POST = {"post_type": "training", "slug": "feeding", "title": words("Feeding")}


@pytest.mark.parametrize("path,start,shown,proof", [
    ("services", SERVICE, "active", {"confirmed_by": "Owner", "confirmed_on": "2027-01-02"}),
    ("testimonials", {"customer_name": "A", "quote": words("Good")}, "active", {"permission_note": "By phone", "permission_on": "2027-01-02"}),
    ("posts", POST, "published", {"reviewed_by": "Vet", "reviewed_on": "2027-01-02"}),
])
def test_needs_proof_before_it_is_shown(client, editor, path, start, shown, proof):
    made = editor.post(f"{A}/{path}", json=start)
    assert made.status_code == 201, made.text
    url = f"{A}/{path}/{made.json()['id']}"
    r = editor.patch(url, json={"updated_at": made.json()["updated_at"], "status": shown})
    assert r.status_code == 422 and "needed_before" in str(r.json()["error"]["fields"])
    rows = lambda: (lambda d: d["items"] if isinstance(d, dict) else d)(client.get(f"/api/v1/{path}").json())  # noqa: E731
    assert rows() == []
    ok = editor.patch(url, json={"updated_at": made.json()["updated_at"], "status": shown, **proof})
    assert ok.status_code == 200 and len(rows()) == 1
    assert not {"confirmed_by", "permission_note", "status"} & set(rows()[0])
    assert editor.delete(url).status_code == 204
    assert rows() == [] and editor.get(url).json()["status"] == "archived"


def test_article_needs_no_reviewer(client, editor):
    made = editor.post(f"{A}/posts", json=POST | {"post_type": "article"}).json()
    r = editor.patch(f"{A}/posts/{made['id']}", json={"updated_at": made["updated_at"], "status": "published"})
    assert r.json()["published_at"] and client.get("/api/v1/posts/feeding").status_code == 200


def test_faq_and_branch(client, editor):
    faq = editor.post(f"{A}/faqs", json={"topic": "eggs", "question": words("Q?"), "answer": words("A.")}).json()
    assert client.get("/api/v1/faqs", params={"topic": "eggs"}).json()[0]["answer"] == {"en": "A.", "mr": None}
    assert editor.delete(f"{A}/faqs/{faq['id']}").status_code == 204 and client.get("/api/v1/faqs").json() == []
    branch = {"branch_no": 2, "name": words("Two"), "phones": ["9579382332"], "map_url": "https://maps.example/x"}
    assert editor.post(f"{A}/branches", json=branch).json()["phones"] == ["+919579382332"]
    assert editor.post(f"{A}/branches", json=branch).json()["error"]["fields"] == {"branch_no": "taken"}
    bad = editor.post(f"{A}/branches", json=branch | {"branch_no": 3, "map_url": "javascript:alert(1)"})
    assert bad.json()["error"]["fields"] == {"map_url": "invalid_address"}


def test_gallery(client, editor, outside):
    group = editor.post(f"{A}/gallery-categories", json={"slug": "eggs", "name": words("Eggs")}).json()
    photo = {"category_id": group["id"], "public_id": "snf/test/gallery/a", "alt_text": words("Eggs")}
    made = editor.post(f"{A}/gallery", json=photo).json()
    assert client.get("/api/v1/gallery", params={"category": "eggs"}).json()["items"][0]["width"] == 1600
    assert editor.delete(f"{A}/gallery-categories/{group['id']}").status_code == 409
    editor.patch(f"{A}/gallery/{made['id']}", json={"updated_at": made["updated_at"], "is_active": False})
    assert client.get("/api/v1/gallery").json()["total"] == 0 and client.get("/api/v1/gallery-categories").json() == []
    assert editor.delete(f"{A}/gallery/{made['id']}").status_code == 204
    assert outside.calls[-1].data["public_id"] == "snf/test/gallery/a"


def test_page_sections(client, editor, owner, content, outside):
    hero = next(s for s in editor.get(f"{A}/pages/home").json() if s["section_key"] == "hero")
    save = lambda http, page, key, **body: http.put(f"{A}/pages/{page}/{key}", json=body)  # noqa: E731
    new = hero["content"] | {"title": words("New title")}
    r = save(editor, "home", "hero", content=new, updated_at=hero["updated_at"])
    assert r.status_code == 200 and not outside.calls  # the photo did not change, so it is not checked again
    assert client.get("/api/v1/pages/home").json()[0]["content"]["title"] == {"en": "New title"}
    assert save(editor, "home", "hero", content=new, updated_at=hero["updated_at"]).status_code == 409
    stamp = r.json()["updated_at"]
    photo = {"public_id": "snf/test/content/b", "alt_text": words("B"), "width": 1, "height": 1}
    r = save(editor, "home", "hero", content=new | {"image": photo}, updated_at=stamp)
    assert r.json()["content"]["image"]["width"] == 1600  # the size comes from Cloudinary, not the browser
    r = save(editor, "home", "hero", content={"title": words("x")}, updated_at=r.json()["updated_at"])
    assert r.json()["error"]["fields"] == {"content.text": "required", "content.image": "required"}
    assert save(editor, "home", "nope", content={}).status_code == 404
    policy = {"content": {"text": words("Our terms")}, "updated_at": owner.get(f"{A}/pages/terms").json()[0]["updated_at"]}
    assert save(editor, "terms", "orders", **policy).status_code == 403
    assert save(owner, "terms", "orders", **policy).status_code == 200


def test_settings(client, owner, editor):
    put = lambda key, value, **more: owner.put(f"{A}/settings/{key}", json={"value": value, **more})  # noqa: E731
    r = put("whatsapp", "95793 82332")
    assert r.json()["value"] == "+919579382332"
    assert put("whatsapp", "72196 87798").status_code == 409  # must say which version was seen
    assert put("whatsapp", "72196 87798", updated_at=r.json()["updated_at"]).status_code == 200
    assert put("whatsapp", "123", updated_at=r.json()["updated_at"]).status_code == 422
    assert put("fssai", "12345678901234").status_code == 200 and put("unknown", 1).status_code == 404
    put("notification_email", "team@example.com")
    shown = client.get("/api/v1/settings").json()
    assert shown == {"whatsapp": "+917219687798", "fssai": "12345678901234"}
    assert len(editor.get(f"{A}/settings").json()) == 3


def test_upload_permit(editor):
    import hashlib
    permit = editor.post(f"{A}/uploads/signature", json={"kind": "gallery"}).json()
    f = permit["fields"]
    text = f"allowed_formats=jpg,png,webp,avif&overwrite=false&public_id={f['public_id']}&timestamp={f['timestamp']}"
    assert f["signature"] == hashlib.sha256((text + "photo-secret").encode()).hexdigest()
    assert f["public_id"].startswith("snf/test/gallery/") and "photo-secret" not in str(permit)
    assert editor.post(f"{A}/uploads/signature", json={"kind": "../x"}).status_code == 422
    codes = [editor.post(f"{A}/uploads/signature", json={"kind": "gallery"}).status_code for _ in range(30)]
    assert codes == [200] * 29 + [429]


def test_publishing(editor, content, outside, db):
    unpublished = lambda: editor.get(f"{A}/publish").json()["unpublished"]  # noqa: E731
    editor.post(f"{A}/services", json=SERVICE | {"slug": "one"})
    assert unpublished() == 1
    change = editor.get(f"{A}/publish").json()["changes"][0]
    assert change["action"] and change["admin"]["display_name"]
    assert editor.post(f"{A}/publish").status_code == 202 and len(outside.to("hook.test")) == 1
    assert editor.post(f"{A}/publish").status_code == 409
    state = editor.get(f"{A}/publish").json()
    assert state["items"][0]["status"] == "requested" and state["items"][0]["change_count"] == 1
    outside.version = {"content_read_at": "2020-01-01T00:00:00Z"}  # still the old site
    assert editor.get(f"{A}/publish").json()["items"][0]["status"] == "requested"
    outside.version = {"content_read_at": datetime.now(UTC).isoformat()}
    editor.post(f"{A}/services", json=SERVICE | {"slug": "two"})  # after the build read the content
    state = editor.get(f"{A}/publish").json()
    assert state["items"][0]["status"] == "live" and state["unpublished"] == 1


def test_publishing_fails(editor, outside, db):
    outside.build_status = 500
    assert editor.post(f"{A}/publish").status_code == 503
    assert editor.get(f"{A}/publish").json()["items"][0]["status"] == "failed"
    outside.build_status = 200
    assert editor.post(f"{A}/publish").status_code == 202  # a failure does not make you wait
    db.execute(update(PublishEvent).values(created_at=datetime.now(UTC) - timedelta(minutes=21)))
    db.commit()
    assert editor.get(f"{A}/publish").json()["items"][0]["error"] in ("no_new_version_seen", "build_not_started")


def test_dashboard(editor, content):
    d = editor.get(f"{A}/dashboard").json()
    assert (d["products_total"], d["products_active"], d["enquiries_total"]) == (8, 8, 0)
    assert d["attention"]["sample_content"] and d["attention"]["stand_in_photos"] > 20 and d["attention"]["missing_marathi"] == 0


def test_drafts_stay_private(client, db):
    seed(db, publish=False)
    for path in ("categories", "services", "faqs", "branches", "testimonials", "gallery-categories"):
        assert client.get(f"/api/v1/{path}").json() == [], path
    for path in ("products", "gallery", "posts"):
        assert client.get(f"/api/v1/{path}").json()["total"] == 0, path
    assert client.get("/api/v1/posts/egg-guide").status_code == 404
    assert db.scalar(select(Product).limit(1)).status == "draft" and db.scalar(select(Category).limit(1)) and date.today()
