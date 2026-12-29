import re
import time

import pytest
from conftest import new_key, signed_in, token

from app.main import app

ID = "00000000-0000-0000-0000-000000000001"
ROUTES = [
    (method.upper(), re.sub(r"\{id\}", ID, path).replace("{page_key}", "home").replace("{section_key}", "hero")
     .replace("{key}", "hours"))
    for path, methods in app.openapi()["paths"].items() if path.startswith("/api/v1/admin") for method in methods
]
OWNER_ONLY = {
    ("DELETE", f"/api/v1/admin/enquiries/{ID}"), ("GET", "/api/v1/admin/enquiries/export.csv"),
    ("PUT", "/api/v1/admin/settings/hours"), ("GET", "/api/v1/admin/admins"), ("POST", "/api/v1/admin/admins"),
    ("PATCH", f"/api/v1/admin/admins/{ID}"), ("GET", "/api/v1/admin/audit-log"),
}


def call(http, method, path, **kw):
    body = {} if method in ("POST", "PATCH", "PUT") else None
    return http.request(method, path, json=body, **kw)


def test_every_admin_route_is_closed(client, editor, db):
    assert len(ROUTES) > 60 and OWNER_ONLY <= set(ROUTES)
    signed_in(db, "editor", uid="gone", is_active=False)
    from app.core.limits import failed_login_limit
    for method, path in ROUTES:
        failed_login_limit.seen.clear()
        assert call(client, method, path).status_code == 401, path
        for uid in ("stranger", "gone"):
            r = call(client, method, path, headers={"Authorization": f"Bearer {token(uid)}"})
            assert (r.status_code, r.json()["error"]["code"]) == (403, "not_authorised"), path
        refused = call(editor, method, path).status_code == 403
        assert refused == ((method, path) in OWNER_ONLY), (method, path)


@pytest.mark.parametrize("make", [
    lambda: "nonsense",
    lambda: token("owner", key=new_key()),
    lambda: token("owner", exp=int(time.time()) - 600, iat=int(time.time()) - 4200),
    lambda: token("owner", aud="other-project"),
    lambda: token("owner", iss="https://securetoken.google.com/other-project"),
])
def test_bad_tokens(client, owner, make):
    assert client.get("/api/v1/admin/me", headers={"Authorization": f"Bearer {make()}"}).status_code == 401


def test_revoked_and_disabled(owner, firebase):
    first, second = owner.get("/api/v1/admin/me").json(), owner.get("/api/v1/admin/me").json()
    assert first["role"] == "owner"
    assert second["last_login_at"] > first["last_login_at"] and second["updated_at"] == first["updated_at"]
    firebase.revoked_at["owner"] = int(time.time()) + 5
    assert owner.get("/api/v1/admin/me").status_code == 401
    firebase.revoked_at.clear()
    firebase.disabled.add("owner")
    assert owner.get("/api/v1/admin/me").status_code == 401


def test_firebase_not_answering(owner, firebase):
    firebase.certs_down = True
    assert owner.get("/api/v1/admin/me").status_code == 503


def test_failed_logins_are_limited(client):
    codes = [client.get("/api/v1/admin/me").status_code for _ in range(21)]
    assert codes[:20] == [401] * 20 and codes[20] == 429


def test_people(owner, firebase, db):
    new = {"email": "Asha@Example.com", "display_name": "Asha", "role": "editor"}
    made = owner.post("/api/v1/admin/admins", json=new)
    assert made.status_code == 201 and made.json()["email"] == "asha@example.com"
    assert len(firebase.created[0]["password"]) > 30
    assert owner.post("/api/v1/admin/admins", json=new).status_code == 409
    asha = made.json()
    changed = owner.patch(f"/api/v1/admin/admins/{asha['id']}", json={"updated_at": asha["updated_at"], "is_active": False})
    assert changed.json()["is_active"] is False and firebase.ended == ["new-asha@example.com"]


def test_last_owner_stays(owner, db):
    me = owner.get("/api/v1/admin/me").json()
    url = f"/api/v1/admin/admins/{me['id']}"
    for change in ({"role": "editor"}, {"is_active": False}):
        assert owner.patch(url, json={"updated_at": me["updated_at"], **change}).status_code == 409
    signed_in(db, "owner", uid="second")
    assert owner.patch(url, json={"updated_at": me["updated_at"], "role": "editor"}).status_code == 200


def test_cors(client):
    ask = {"Access-Control-Request-Method": "POST"}
    good = client.options("/api/v1/enquiries", headers={"Origin": "https://site.test", **ask})
    assert good.headers["access-control-allow-origin"] == "https://site.test"
    bad = client.options("/api/v1/enquiries", headers={"Origin": "https://evil.test", **ask})
    assert "access-control-allow-origin" not in bad.headers
