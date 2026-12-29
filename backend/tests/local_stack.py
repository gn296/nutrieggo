"""The real API with stand-ins for Cloudinary, for trying the whole site on one computer:

    uvicorn tests.local_stack:app --port 8010

Login uses Firebase's own emulator. Never used in production.
"""
from app.core.config import get_settings
from app.integrations import cloudinary

assert get_settings().environment == "local"
cloudinary.inspect = lambda public_id, kind: (1600, 1200)
cloudinary.remove = lambda public_id: None

from app.main import app  # noqa: E402

__all__ = ["app"]
