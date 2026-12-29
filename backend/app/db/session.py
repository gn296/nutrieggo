from collections.abc import Iterator
from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


@lru_cache
def session_factory() -> sessionmaker[Session]:
    engine = create_engine(
        get_settings().database_url,
        pool_size=5, max_overflow=5, pool_timeout=10, pool_recycle=240,
        pool_pre_ping=True,  # Neon sleeps after 5 minutes and drops idle connections
        # Neon's pooled address shares connections, so statements are not kept prepared.
        connect_args={"prepare_threshold": None, "connect_timeout": 15},
    )
    return sessionmaker(engine, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    with session_factory()() as db:
        yield db


Db = Annotated[Session, Depends(get_db)]
