import os

from sqlalchemy import create_engine, pool

from alembic import context
from app.core.config import Settings
from app.models import Base


def address() -> str:
    """Migrations use Neon's direct address, not the pooled one the app uses."""
    direct = os.environ.get("MIGRATION_DATABASE_URL") or os.environ.get("DATABASE_URL")
    if direct:
        return Settings.use_psycopg(direct)
    return Settings().database_url


with create_engine(address(), poolclass=pool.NullPool).connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata, compare_type=True)
    with context.begin_transaction():
        context.run_migrations()
