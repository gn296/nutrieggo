"""Adds the first owner. Run once, on a trusted computer:

    python -m scripts.create_admin --email name@example.com --name "Name"

Afterwards that person opens the login page and uses "Forgot password" to set their own password.
"""
import argparse
import sys

from sqlalchemy import select

from app.db.session import session_factory
from app.integrations.firebase import find_or_create_user
from app.models import Admin
from app.schemas.admin import AdminIn

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--email", required=True)
    parser.add_argument("--name", required=True)
    parser.add_argument("--role", choices=["owner", "editor"], default="owner")
    given = parser.parse_args()
    person = AdminIn(email=given.email.lower(), display_name=given.name, role=given.role)
    with session_factory()() as db:
        if db.scalar(select(Admin.id).where(Admin.email == person.email)):
            sys.exit("This person is already on the list. Nothing was changed.")
        db.add(Admin(firebase_uid=find_or_create_user(person.email, person.display_name), **person.model_dump()))
        db.commit()
    print("Added. They can now set a password with 'Forgot password' on the login page.")
