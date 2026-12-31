from fastapi import APIRouter, Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.core.config import get_settings
from app.core.errors import add_error_handlers
from app.core.limits import limit_public
from app.core.logging import set_up_logging
from app.core.middleware import RequestContext
from app.core.security import current_admin
from app.db.session import Db
from app.routers.admin import catalogue as admin_catalogue
from app.routers.admin import content as admin_content
from app.routers.admin import enquiries as admin_enquiries
from app.routers.admin import site as admin_site
from app.routers.public import catalogue, content, enquiries

set_up_logging()
settings = get_settings()
# The API's own pages are for development. Online they are off.
hidden = {"docs_url": None, "redoc_url": None, "openapi_url": None} if settings.is_online else {"redoc_url": None}
app = FastAPI(title="Nutrieggo API", version="1.0", **hidden)

app.add_middleware(RequestContext)
app.add_middleware(  # added last, so it is outermost and errors also carry its headers
    CORSMiddleware, allow_origins=settings.origins, allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"], expose_headers=["Retry-After", "X-Request-ID"], max_age=3600)
add_error_handlers(app)

public = APIRouter(prefix="/api/v1", dependencies=[Depends(limit_public)])
for module in (catalogue, content, enquiries):
    public.include_router(module.router)

# The login check sits here, on the whole group, so a new admin address cannot be left open.
admin = APIRouter(prefix="/api/v1/admin", dependencies=[Depends(current_admin)])
for module in (admin_site, admin_catalogue, admin_enquiries, admin_content):
    admin.include_router(module.router)

app.include_router(public)
app.include_router(admin)


@app.get("/health/live", tags=["Health"])
def live() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/health/ready", tags=["Health"])
def ready(db: Db) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ok"}
