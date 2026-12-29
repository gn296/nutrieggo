import httpx

from app.core.config import get_settings
from app.core.errors import ApiError, invalid

URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"
ASK_AGAIN = {"missing-input-response", "invalid-input-response", "timeout-or-duplicate"}


def check(token: str, ip: str) -> None:
    secret = get_settings().turnstile_secret_key
    if not secret:  # never empty in production, see core/config.py
        return
    if not token:
        raise invalid(turnstile_token="required")
    try:
        reply = httpx.post(URL, json={"secret": secret, "response": token, "remoteip": ip}, timeout=10).json()
    except (httpx.HTTPError, ValueError) as error:
        raise ApiError("service_unavailable") from error
    if not reply.get("success"):
        if ASK_AGAIN & set(reply.get("error-codes", [])):
            raise invalid(turnstile_token="failed")
        raise ApiError("service_unavailable")
