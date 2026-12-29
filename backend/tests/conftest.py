"""Tests run on a real PostgreSQL database. Outside services are faked at the network edge,
so our own code for them is tested too. Admin tokens are signed with a throwaway key and go
through Firebase's real checking code."""
import base64
import datetime as dt
import json
import os
import time
from types import SimpleNamespace

import httpx
import jwt
import pytest
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa

URL = os.environ.get("TEST_DATABASE_URL", "postgresql://postgres@localhost:5433/snf_test")
if not URL.rsplit("/", 1)[-1].split("?")[0].endswith("_test"):
    raise SystemExit("TEST_DATABASE_URL must name a database ending in _test, because tests empty it.")


def new_key():
    return rsa.generate_private_key(public_exponent=65537, key_size=2048)


def pem(key) -> str:
    return key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                             serialization.NoEncryption()).decode()


KEY = new_key()
_name = x509.Name([x509.NameAttribute(x509.NameOID.COMMON_NAME, "test")])
_now = dt.datetime.now(dt.UTC)
CERT = (x509.CertificateBuilder().subject_name(_name).issuer_name(_name).public_key(KEY.public_key()).serial_number(1)
        .not_valid_before(_now - dt.timedelta(days=1)).not_valid_after(_now + dt.timedelta(days=1))
        .sign(KEY, hashes.SHA256()).public_bytes(serialization.Encoding.PEM).decode())
ACCOUNT = {"type": "service_account", "project_id": "snf-test", "private_key_id": "k", "private_key": pem(KEY),
           "client_email": "t@snf-test.iam.gserviceaccount.com", "client_id": "1",
           "token_uri": "https://oauth2.googleapis.com/token"}
os.environ.update({
    "ENVIRONMENT": "test", "DATABASE_URL": URL, "MIGRATION_DATABASE_URL": URL, "SITE_URL": "https://site.test",
    "ALLOWED_ORIGINS": "https://site.test", "BUILD_API_KEY": "build-key", "CLIENT_IP_HEADER": "cf-connecting-ip",
    "FIREBASE_SERVICE_ACCOUNT": base64.b64encode(json.dumps(ACCOUNT).encode()).decode(),
    "CLOUDINARY_CLOUD_NAME": "cloud", "CLOUDINARY_API_KEY": "123", "CLOUDINARY_API_SECRET": "photo-secret",
    "CLOUDINARY_FOLDER": "snf/test", "BREVO_API_KEY": "brevo-secret", "EMAIL_SENDER": "web@example.com",
    "TURNSTILE_SECRET_KEY": "turnstile-secret", "CLOUDFLARE_DEPLOY_HOOK_URL": "https://hook.test/build",
})

from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402

from alembic import command  # noqa: E402
from app.core import limits  # noqa: E402
from app.db.session import session_factory  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Admin, Base  # noqa: E402
from scripts.seed import seed  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def tables():
    with session_factory()() as db:
        db.execute(text("DROP SCHEMA public CASCADE; CREATE SCHEMA public"))
        db.commit()
    command.upgrade(Config("alembic.ini"), "head")


@pytest.fixture(autouse=True)
def clean():
    with session_factory()() as db:
        names = ", ".join(t.name for t in Base.metadata.sorted_tables)
        db.execute(text(f"TRUNCATE {names} RESTART IDENTITY CASCADE"))
        db.commit()
    for limiter in limits.ALL:
        limiter.seen.clear()


@pytest.fixture
def db():
    with session_factory()() as session:
        yield session


@pytest.fixture
def content(db):
    seed(db, publish=True)


@pytest.fixture(autouse=True)
def firebase(monkeypatch):
    """What Firebase's servers would answer."""
    state = SimpleNamespace(disabled=set(), revoked_at={}, ended=[], created=[], certs_down=False)

    def certs(*_):
        if state.certs_down:
            from google.auth.exceptions import TransportError
            raise TransportError("down")
        return {"k": CERT}

    def get_user(self, uid):
        return SimpleNamespace(uid=uid, disabled=uid in state.disabled,
                               tokens_valid_after_timestamp=state.revoked_at.get(uid, 0) * 1000)

    monkeypatch.setattr("google.oauth2.id_token._fetch_certs", certs)
    monkeypatch.setattr("firebase_admin._auth_client.Client.get_user", get_user)
    monkeypatch.setattr("app.integrations.firebase.auth.revoke_refresh_tokens", lambda uid, app: state.ended.append(uid))

    def by_email(email, app):
        from firebase_admin import auth
        raise auth.UserNotFoundError("none")

    def create(**kw):
        state.created.append(kw)
        return SimpleNamespace(uid="new-" + kw["email"])

    monkeypatch.setattr("app.integrations.firebase.auth.get_user_by_email", by_email)
    monkeypatch.setattr("app.integrations.firebase.auth.create_user", create)
    return state


@pytest.fixture(autouse=True)
def outside(monkeypatch):
    """Every call to an outside service lands here. Anything unexpected fails the test."""
    state = SimpleNamespace(
        calls=[], photo={"format": "jpg", "bytes": 500_000, "width": 1600, "height": 2000}, photo_status=200,
        human={"success": True}, mail_status=201, build_status=200, version=None, down=set())

    def answer(method, url, **kw):
        state.calls.append(SimpleNamespace(method=method, url=url, **kw))
        host = httpx.URL(url).host
        if host in state.down:
            raise httpx.ConnectTimeout("down")
        request = httpx.Request(method, url)
        reply = lambda status, body=None: httpx.Response(status, json=body or {}, request=request)  # noqa: E731
        if host == "api.cloudinary.com":
            return reply(state.photo_status, state.photo) if method == "GET" else reply(200)
        if host == "challenges.cloudflare.com":
            return reply(200, state.human)
        if host == "api.brevo.com":
            return reply(state.mail_status)
        if host == "hook.test":
            return reply(state.build_status)
        if url == "https://site.test/version.json":
            return reply(200, state.version) if state.version else reply(404)
        raise AssertionError(f"unexpected outside call: {url}")

    monkeypatch.setattr(httpx, "get", lambda url, **kw: answer("GET", url, **kw))
    monkeypatch.setattr(httpx, "post", lambda url, **kw: answer("POST", url, **kw))
    state.to = lambda host: [c for c in state.calls if httpx.URL(c.url).host == host]
    return state


def token(uid="owner", key=KEY, **claims):
    now = int(time.time())
    body = {"iss": "https://securetoken.google.com/snf-test", "aud": "snf-test", "sub": uid, "iat": now - 10,
            "exp": now + 3600, "auth_time": now - 10} | claims
    return jwt.encode(body, key, algorithm="RS256", headers={"kid": "k"})


@pytest.fixture
def client():
    return TestClient(app, raise_server_exceptions=False)


def signed_in(db, role, **more):
    uid = more.pop("uid", role)
    person = Admin(firebase_uid=uid, email=f"{uid}@example.com", display_name=uid.title(), role=role, **more)
    db.add(person)
    db.commit()
    http = TestClient(app, raise_server_exceptions=False, headers={"Authorization": f"Bearer {token(uid)}"})
    http.id = str(person.id)
    return http


@pytest.fixture
def owner(db):
    return signed_in(db, "owner")


@pytest.fixture
def editor(db):
    return signed_in(db, "editor")


def words(en, mr=None):
    return {"en": en, "mr": mr} if mr else {"en": en}
