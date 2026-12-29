"""Photos go from the browser straight to Cloudinary. The API signs each upload and checks the result."""
import hashlib
import logging
import time
import uuid
from datetime import UTC, datetime

import httpx

from app.core.config import get_settings
from app.core.errors import ApiError, invalid

log = logging.getLogger("snf")
FORMATS = ("jpg", "png", "webp", "avif")
MAX_BYTES = 10 * 1024 * 1024
BASE = "https://api.cloudinary.com/v1_1"


def _settings():
    settings = get_settings()
    if not (settings.cloudinary_cloud_name and settings.cloudinary_api_key and settings.cloudinary_api_secret):
        raise ApiError("service_unavailable", "Photo storage is not set up yet.")
    return settings


def sign(fields: dict[str, str], secret: str) -> str:
    text = "&".join(f"{name}={fields[name]}" for name in sorted(fields))
    return hashlib.sha256((text + secret).encode()).hexdigest()


def upload_permit(kind: str) -> dict:
    """Allows one image, under one name chosen here, for one hour."""
    settings = _settings()
    now = int(time.time())
    signed = {
        "public_id": f"{settings.cloudinary_folder}/{kind}/{uuid.uuid4().hex}",
        "allowed_formats": ",".join(FORMATS), "overwrite": "false", "timestamp": str(now),
    }
    return {
        "upload_url": f"{BASE}/{settings.cloudinary_cloud_name}/image/upload",
        "fields": signed | {"api_key": settings.cloudinary_api_key,
                            "signature": sign(signed, settings.cloudinary_api_secret)},
        "max_bytes": MAX_BYTES,
        "expires_at": datetime.fromtimestamp(now + 3600, UTC),
    }


def inspect(public_id: str, kind: str) -> tuple[int, int]:
    """Confirms with Cloudinary that the photo exists and is allowed. Returns its width and height."""
    settings = _settings()
    if not public_id.startswith(f"{settings.cloudinary_folder}/{kind}/"):
        raise invalid(public_id="wrong_folder")
    try:
        reply = httpx.get(
            f"{BASE}/{settings.cloudinary_cloud_name}/resources/image/upload/{public_id}",
            auth=(settings.cloudinary_api_key, settings.cloudinary_api_secret), timeout=15)
        if reply.status_code == 404:
            raise invalid(public_id="not_uploaded")
        reply.raise_for_status()
        found = reply.json()
    except (httpx.HTTPError, ValueError) as error:
        raise ApiError("service_unavailable", "Photo storage is not answering.") from error
    if found.get("format") not in FORMATS or found.get("bytes", MAX_BYTES + 1) > MAX_BYTES:
        remove(public_id)
        raise invalid(public_id="not_allowed")
    return found["width"], found["height"]


def remove(public_id: str) -> None:
    """A file left behind does no harm, so a failure here is logged and not shown."""
    try:
        settings = _settings()
        signed = {"public_id": public_id, "timestamp": str(int(time.time())), "invalidate": "true"}
        httpx.post(
            f"{BASE}/{settings.cloudinary_cloud_name}/image/destroy", timeout=15,
            data=signed | {"api_key": settings.cloudinary_api_key,
                           "signature": sign(signed, settings.cloudinary_api_secret)},
        ).raise_for_status()
    except (httpx.HTTPError, ApiError):
        log.warning("photo file left behind", extra={"public_id": public_id})
