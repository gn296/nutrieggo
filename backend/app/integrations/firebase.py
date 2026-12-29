"""Admin login. Firebase proves who someone is. The admins table decides what they may do."""
import base64
import json
import os
import secrets
from functools import lru_cache

import firebase_admin
from firebase_admin import auth, credentials
from firebase_admin.exceptions import FirebaseError

from app.core.config import get_settings
from app.core.errors import ApiError


@lru_cache
def firebase_app() -> firebase_admin.App:
    if os.environ.get("FIREBASE_AUTH_EMULATOR_HOST"):  # refused online, see core/config.py
        return firebase_admin.initialize_app(options={"projectId": "demo-snf", "httpTimeout": 15})
    given = get_settings().firebase_service_account.strip()
    if not given:
        raise ApiError("service_unavailable", "Admin login is not set up yet.")
    account = json.loads(given if given.startswith("{") else base64.b64decode(given))
    return firebase_admin.initialize_app(credentials.Certificate(account), options={"httpTimeout": 15})


def verify_token(token: str) -> str:
    """Checks signature, project, expiry and revocation. Returns the Firebase user ID."""
    try:
        return auth.verify_id_token(token, app=firebase_app(), check_revoked=True)["uid"]
    except auth.CertificateFetchError as error:
        raise ApiError("service_unavailable") from error
    except (auth.InvalidIdTokenError, auth.UserDisabledError, auth.UserNotFoundError, ValueError) as error:
        raise ApiError("not_authenticated") from error
    except FirebaseError as error:
        raise ApiError("service_unavailable") from error


def find_or_create_user(email: str, display_name: str) -> str:
    """New people get a random password nobody sees. They set their own from Firebase's reset email."""
    try:
        try:
            return auth.get_user_by_email(email, app=firebase_app()).uid
        except auth.UserNotFoundError:
            return auth.create_user(
                email=email, display_name=display_name, password=secrets.token_urlsafe(32), app=firebase_app()).uid
    except (FirebaseError, ValueError) as error:
        raise ApiError("service_unavailable", "Firebase did not accept the new person. Please try again.") from error


def end_sessions(uid: str) -> None:
    try:
        auth.revoke_refresh_tokens(uid, app=firebase_app())
    except (FirebaseError, ValueError) as error:
        raise ApiError("service_unavailable") from error
