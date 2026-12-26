from __future__ import annotations

from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

Base = declarative_base()

_engine = None
_SessionLocal = None
_current_db_path: Path | None = None


def configure_database(db_path: Path):
    global _engine, _SessionLocal, _current_db_path
    db_path.parent.mkdir(parents=True, exist_ok=True)
    if _engine is not None:
        _engine.dispose()
    _current_db_path = db_path
    url = f"sqlite:///{db_path.as_posix()}"
    _engine = create_engine(url, connect_args={"check_same_thread": False}, future=True)
    _SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_engine, future=True)
    Base.metadata.create_all(bind=_engine)
    return _engine


def get_engine():
    if _engine is None:
        from app.config import settings

        configure_database(settings.DB_PATH)
    return _engine


def get_session_factory():
    if _SessionLocal is None:
        get_engine()
    return _SessionLocal


def get_db():
    session_factory = get_session_factory()
    db = session_factory()
    try:
        yield db
    finally:
        db.close()
