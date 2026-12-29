from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select

from app.core.errors import ApiError
from app.core.limits import admin_limit, client_ip, failed_login_limit
from app.db.session import Db
from app.integrations import firebase
from app.models import Admin

bearer = HTTPBearer(auto_error=False, description="Firebase ID token")


def current_admin(
    request: Request, db: Db, given: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> Admin:
    """Being logged in to Firebase is not enough. An active row in admins is needed too."""
    try:
        if given is None:
            raise ApiError("not_authenticated")
        uid = firebase.verify_token(given.credentials)
        admin = db.scalar(select(Admin).where(Admin.firebase_uid == uid, Admin.is_active))
        if admin is None:
            raise ApiError("not_authorised")
    except ApiError as error:
        if error.status in (401, 403):
            failed_login_limit.check(client_ip(request))
        raise
    admin_limit.check(str(admin.id))
    return admin


Editor = Annotated[Admin, Depends(current_admin)]


def current_owner(admin: Editor) -> Admin:
    if admin.role != "owner":
        raise ApiError("not_authorised")
    return admin


Owner = Annotated[Admin, Depends(current_owner)]
