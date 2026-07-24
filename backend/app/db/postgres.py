"""PostgreSQL persistence — historical metric snapshots (graceful/optional).

If ``use_postgres`` is off or the DB is unreachable, ``persist_snapshot`` is a no-op
and the app relies on the in-memory replay buffer. Tables are created on first
successful connect. Swap this for TimescaleDB later without touching services.
"""
from __future__ import annotations

from app.config import settings

_engine = None
_Session = None
_ready = False


def init() -> bool:
    """Attempt to connect + create tables. Returns True if PostgreSQL is available."""
    global _engine, _Session, _ready
    if not settings.use_postgres or not settings.postgres_url:
        return False
    try:
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker

        from app.models.records import Base

        _engine = create_engine(settings.postgres_url, pool_pre_ping=True, future=True)
        Base.metadata.create_all(_engine)
        _Session = sessionmaker(bind=_engine, expire_on_commit=False)
        _ready = True
    except Exception:
        _ready = False
    return _ready


def persist_snapshot(snapshot: dict) -> None:
    if not _ready or _Session is None:
        return
    try:
        from app.models.records import MetricSnapshot

        k = snapshot["kpis"]
        with _Session() as s:
            s.add(MetricSnapshot(rps=k["rps"], cache_hit=k["cacheHitPct"], gpu_util=k["gpuUtilPct"],
                                 saved_today=k["moneySavedToday"], payload=snapshot))
            s.commit()
    except Exception:
        pass


def available() -> bool:
    return _ready
