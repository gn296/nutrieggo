"""Removes personal details from enquiries closed 12 months ago or earlier. Meant to run weekly."""
from app.db.session import session_factory
from app.services.enquiries import erase_old

if __name__ == "__main__":
    with session_factory()() as db:
        print(f"Erased details in {erase_old(db)} enquiries.")
