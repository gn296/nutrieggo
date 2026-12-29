import json
import logging
from types import SimpleNamespace

import pytest
from alembic.config import Config
from pydantic import ValidationError
from sqlalchemy.exc import OperationalError

from alembic import command
from app.core.config import Settings, get_settings
from app.core.logging import JsonFormatter


def test_health(client):
    assert client.get("/health/live").json() == client.get("/health/ready").json() == {"status": "ok"}


def test_crash_shows_nothing_inside(client, monkeypatch, caplog):
    def crash(*a, **k):
        raise RuntimeError("password=hunter2")
    monkeypatch.setattr("app.services.products.public_one", crash)
    r = client.get("/api/v1/products/x", headers={"Origin": "https://site.test"})
    assert r.status_code == 500 and r.json()["error"]["code"] == "server_error" and "hunter2" not in r.text
    assert r.headers["access-control-allow-origin"] and r.headers["x-request-id"] == r.json()["error"]["request_id"]


def test_database_away(client, monkeypatch):
    def away(*a, **k):
        raise OperationalError("SELECT secret", {}, Exception("host=db"))
    monkeypatch.setattr("app.services.products.public_one", away)
    r = client.get("/api/v1/products/x")
    assert r.status_code == 503 and "host" not in r.text


def test_log_leaves_out_error_text():
    try:
        raise ValueError("Asha 9876543210")
    except ValueError:
        import sys
        line = JsonFormatter().format(logging.LogRecord("snf", 40, "f", 1, "x", (), sys.exc_info()))
    assert json.loads(line)["error"] == "ValueError" and "9876543210" not in line


def test_size_and_shape(client):
    big = client.post("/api/v1/enquiries", content=b"x" * 102_401)
    assert big.status_code == 413
    def parts():
        for _ in range(11):
            yield b"x" * 10_000
    assert client.post("/api/v1/enquiries", content=parts()).status_code == 413  # no length announced
    assert client.post("/api/v1/enquiries", content=b"{nope", headers={"Content-Type": "application/json"}).status_code == 400
    assert client.get("/api/v1/products", params={"q": "\x00"}).status_code == 400
    assert client.get("/api/v1/nothing").json()["error"]["code"] == "not_found"
    assert client.delete("/api/v1/products").status_code == 405


def test_public_limit_and_build_key(client):
    ip = {"cf-connecting-ip": "3.3.3.3"}
    codes = [client.get("/api/v1/faqs", headers=ip).status_code for _ in range(121)]
    assert codes[119:] == [200, 429]
    assert client.get("/api/v1/faqs", headers=ip | {"x-build-key": "build-key"}).status_code == 200
    assert client.get("/api/v1/faqs", headers=ip | {"x-build-key": "wrong"}).status_code == 429


def test_production_refuses_unsafe_settings(monkeypatch):
    good = get_settings().model_dump() | {"environment": "production"}
    Settings(**good)
    for change in ({"turnstile_secret_key": ""}, {"allowed_origins": "*"}, {"allowed_origins": "http://localhost:5173"}):
        with pytest.raises(ValidationError):
            Settings(**good | change)
    staging = good | {"environment": "staging", "turnstile_secret_key": "", "brevo_api_key": "", "cloudinary_api_key": ""}
    Settings(**staging)
    for change in ({"build_api_key": ""}, {"firebase_service_account": ""}, {"allowed_origins": "http://localhost:5173"}):
        with pytest.raises(ValidationError):
            Settings(**staging | change)
    monkeypatch.setenv("FIREBASE_AUTH_EMULATOR_HOST", "localhost:9099")
    for settings in (good, staging):
        with pytest.raises(ValidationError):
            Settings(**settings)


def test_the_firebase_key_can_be_pasted_as_it_was_downloaded(monkeypatch):
    import base64
    import json

    from app.integrations import firebase
    encoded = get_settings().firebase_service_account
    used = []
    monkeypatch.setattr(firebase.firebase_admin, "initialize_app", lambda key, options: used.append(key.project_id))
    for text in (encoded, json.dumps(json.loads(base64.b64decode(encoded)), indent=2) + "\n"):
        monkeypatch.setattr(firebase, "get_settings", lambda text=text: SimpleNamespace(firebase_service_account=text))
        firebase.firebase_app.__wrapped__()
    assert used == ["snf-test", "snf-test"]


@pytest.mark.parametrize("environment", ["staging", "production"])
def test_the_api_pages_are_hidden_online(environment):
    import os
    import subprocess
    import sys
    code = "from app.main import app; print([r.path for r in app.routes if getattr(r,'path','') in ('/docs','/redoc','/openapi.json')])"
    done = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, env=os.environ | {"ENVIRONMENT": environment})
    assert done.stdout.strip() == "[]", done.stderr


def test_migrations_down_and_up():
    config = Config("alembic.ini")
    command.downgrade(config, "-1")
    command.upgrade(config, "head")
    command.check(config)
