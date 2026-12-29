import httpx

from app.core.config import get_settings


def send(to: str, subject: str, text: str, reply_to: str | None = None) -> bool:
    """Plain text only, so nothing a visitor typed can act as HTML."""
    settings = get_settings()
    if not settings.brevo_api_key:
        return False
    body = {"sender": {"email": settings.email_sender, "name": "Website"}, "to": [{"email": to}],
            "subject": subject, "textContent": text}
    if reply_to:
        body["replyTo"] = {"email": reply_to}
    try:
        reply = httpx.post("https://api.brevo.com/v3/smtp/email", json=body,
                           headers={"api-key": settings.brevo_api_key}, timeout=20)
        return reply.is_success
    except httpx.HTTPError:
        return False
