from datetime import datetime

import httpx
from pydantic import AwareDatetime, BaseModel, ValidationError

from app.core.config import get_settings


class Version(BaseModel):
    content_read_at: AwareDatetime


def start_build() -> bool:
    url = get_settings().cloudflare_deploy_hook_url
    if not url:
        return False
    try:
        return httpx.post(url, timeout=20).is_success
    except httpx.HTTPError:
        return False


def live_content_time() -> datetime | None:
    """Each build puts a small version.json on the site, saying when it read the content."""
    try:
        reply = httpx.get(f"{get_settings().site_url}/version.json", timeout=5, headers={"Cache-Control": "no-cache"})
        return Version.model_validate_json(reply.content).content_read_at if reply.is_success else None
    except (httpx.HTTPError, ValidationError):
        return None
