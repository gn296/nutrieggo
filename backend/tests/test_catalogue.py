from concurrent.futures import ThreadPoolExecutor

import pytest
from conftest import words
from sqlalchemy import select

from app.models import Category, Product

A = "/api/v1/admin"
VARIANT = {"label": words("1 kg"), "unit": "kg", "unit_quantity": "1", "price": "699"}
PHOTO = {"public_id": "snf/test/products/one", "alt_text": words("A hen")}


@pytest.fixture
def product(editor):
    group = editor.post(f"{A}/categories", json={"slug": "birds", "name": words("Birds", "कोंबड्या")}).json()
    r = editor.post(f"{A}/products", json={"category_id": group["id"], "slug": "hen", "name": words("Hen", "कोंबडी")})
    assert r.status_code == 201, r.text
    return r.json()


def test_life_of_a_product(client, editor, product):
    url = f"{A}/products/{product['id']}"

    def patch(**change):
        return editor.patch(url, json={"updated_at": editor.get(url).json()["updated_at"], **change})

    assert product["status"] == "draft" and client.get("/api/v1/products/hen").status_code == 404
    assert patch(status="active").json()["error"]["fields"] == {"status": "needs_option"}
    option = editor.post(f"{url}/variants", json=VARIANT).json()
    assert patch(status="active").json()["error"]["fields"] == {"status": "needs_photo"}
    photo = editor.post(f"{url}/images", json=PHOTO).json()
    assert (photo["width"], photo["height"], photo["is_primary"]) == (1600, 2000, True)
    assert patch(status="active").status_code == 200
    shown = client.get("/api/v1/products/hen").json()
    assert shown["variants"][0]["price"] == "699.00" and "status" not in shown and "source_note" not in shown["images"][0]

    # What an active product needs cannot be taken away
    assert editor.delete(f"{A}/variants/{option['id']}").status_code == 422
    off = editor.patch(f"{A}/variants/{option['id']}", json={"updated_at": option["updated_at"], "is_active": False})
    assert off.status_code == 422
    assert editor.delete(f"{A}/product-images/{photo['id']}").status_code == 422
    assert editor.delete(f"{A}/categories/{product['category_id']}").status_code == 409

    assert editor.delete(url).status_code == 204
    assert client.get("/api/v1/products/hen").status_code == 404 and client.get("/api/v1/categories").json() == []
    assert patch(status="active").status_code == 200 and client.get("/api/v1/products/hen").status_code == 200


def test_refused_changes(editor, product):
    url = f"{A}/products"
    same = editor.post(url, json={"category_id": product["category_id"], "slug": "hen", "name": words("Hen")})
    assert same.status_code == 409 and same.json()["error"]["fields"] == {"slug": "taken"}
    base = {"category_id": product["category_id"], "slug": "x", "name": words("X")}
    for change, field in (
        ({"name": {"mr": "फक्त मराठी"}}, "name.en"), ({"name": words(" ")}, "name.en"), ({"slug": "Not OK"}, "slug"),
        ({"status": "active"}, "status"), ({"nmae": "typo"}, "nmae"),
    ):
        r = editor.post(url, json=base | change)
        assert r.status_code == 422 and field in r.json()["error"]["fields"], r.text
    assert editor.post(url, json=base | {"category_id": product["id"]}).status_code == 409
    blank = editor.patch(f"{url}/{product['id']}", json={"updated_at": product["updated_at"], "name": None})
    assert blank.json()["error"]["fields"] == {"name": "required"}


@pytest.mark.parametrize("change,field", [
    ({"compare_at_price": "699"}, "compare_at_price"), ({"price": None, "compare_at_price": "800"}, "compare_at_price"),
    ({"price": "-1"}, "price"), ({"price": "1.999"}, "price"), ({"unit_quantity": "0"}, "unit_quantity"),
    ({"min_quantity": 5, "max_quantity": 4}, "max_quantity"),
])
def test_price_rules(editor, product, change, field):
    r = editor.post(f"{A}/products/{product['id']}/variants", json=VARIANT | change)
    assert r.status_code == 422 and list(r.json()["error"]["fields"]) == [field], r.text


def test_two_people_editing(editor, product):
    url = f"{A}/products/{product['id']}"
    first = {"updated_at": product["updated_at"], "name": words("First")}
    assert editor.patch(url, json=first).status_code == 200
    assert editor.patch(url, json=first | {"name": words("Second")}).status_code == 409
    assert editor.get(url).json()["name"]["en"] == "First"
    seen = editor.get(url).json()["updated_at"]
    with ThreadPoolExecutor(6) as pool:  # really at the same moment
        codes = list(pool.map(lambda i: editor.patch(url, json={"updated_at": seen, "name": words(f"N{i}")}).status_code, range(6)))
    assert sorted(codes) == [200] + [409] * 5


def test_quick_prices_all_or_none(editor, content, client):
    rows = editor.get(f"{A}/products", params={"q": "eggs"}).json()["items"][0]["variants"]
    items = [{"id": r["id"], "updated_at": r["updated_at"], "price": "111"} for r in rows]
    bad = [*items[:2], items[2] | {"updated_at": "2020-01-01T00:00:00Z"}]
    prices = lambda: [v["price"] for v in client.get("/api/v1/products/gavran-eggs").json()["variants"]]  # noqa: E731
    assert editor.patch(f"{A}/variants", json={"items": bad}).status_code == 409 and prices()[0] == "100.00"
    assert editor.patch(f"{A}/variants", json={"items": items}).status_code == 200 and prices() == ["111.00"] * 3


def test_main_photo(editor, product, outside):
    url = f"{A}/products/{product['id']}/images"
    first = editor.post(url, json=PHOTO).json()
    second = editor.post(url, json=PHOTO | {"public_id": "snf/test/products/two", "is_primary": True}).json()
    main = lambda: [i["id"] for i in editor.get(f"{A}/products/{product['id']}").json()["images"] if i["is_primary"]]  # noqa: E731
    assert main() == [second["id"]]
    first = editor.get(f"{A}/products/{product['id']}").json()["images"][1]
    assert editor.patch(f"{A}/product-images/{first['id']}", json={"updated_at": first["updated_at"], "is_primary": True}).status_code == 200
    assert main() == [first["id"]]
    assert editor.delete(f"{A}/product-images/{first['id']}").status_code == 204 and main() == [second["id"]]
    assert outside.calls[-1].url.endswith("/image/destroy") and outside.calls[-1].data["public_id"] == PHOTO["public_id"]


@pytest.mark.parametrize("change,code", [
    ({"format": "svg"}, "not_allowed"), ({"format": "gif"}, "not_allowed"), ({"bytes": 11 * 1024 * 1024}, "not_allowed"),
])
def test_photo_not_allowed(editor, product, outside, change, code):
    outside.photo |= change
    r = editor.post(f"{A}/products/{product['id']}/images", json=PHOTO)
    assert r.json()["error"]["fields"] == {"public_id": code}
    assert outside.calls[-1].url.endswith("/image/destroy")


def test_photo_from_elsewhere(editor, product, outside):
    url = f"{A}/products/{product['id']}/images"
    for public_id in ("other/products/x", "snf/test/gallery/x", "snf/test/products/../x", "stand-in/rooster-dark"):
        assert editor.post(url, json=PHOTO | {"public_id": public_id}).status_code == 422
    assert not outside.calls
    outside.photo_status = 404
    assert editor.post(url, json=PHOTO).json()["error"]["fields"] == {"public_id": "not_uploaded"}
    outside.down.add("api.cloudinary.com")
    assert editor.post(url, json=PHOTO).status_code == 503


def test_public_lists(client, content, db):
    get = lambda **q: client.get("/api/v1/products", params=q).json()  # noqa: E731
    assert get()["total"] == 8 and get(category="gavran-chicks")["total"] == 3
    assert get(q="अंडी")["total"] == 1 and get(q="GAVRAN eggs")["total"] == 1 and get(q="_")["total"] == 0
    two = get(page=2, page_size=2)
    assert len(two["items"]) == 2 and two["total"] == 8
    assert client.get("/api/v1/products", params={"page_size": 101}).status_code == 422
    eggs = db.scalar(select(Product).where(Product.slug == "gavran-eggs"))
    for v in eggs.variants:
        v.availability = "out_of_stock"
    eggs.variants[0].is_active = False
    db.scalar(select(Category).where(Category.slug == "gavran-chicks")).is_active = False
    db.commit()
    assert [p["slug"] for p in get(in_stock=True)["items"]] == ["gavran-chicken", "grown-gavran-hens", "mixed-grain-feed"]
    assert len(client.get("/api/v1/products/gavran-eggs").json()["variants"]) == 2
    assert client.get("/api/v1/products/day-old-gavran-chicks").status_code == 404
    db.expire_all()
    assert len(eggs.variants) == 3  # reading must never delete anything
