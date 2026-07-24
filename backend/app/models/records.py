"""SQLAlchemy ORM models — historical metrics, events and request logs (PostgreSQL).

Used for long-term history and replay. Absent PostgreSQL, the app never touches these
(the engine keeps an in-memory ring buffer instead).
"""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Float, Integer, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class MetricSnapshot(Base):
    """One MissionData frame, for historical charts and replay."""
    __tablename__ = "metric_snapshots"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ts: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, index=True)
    rps: Mapped[int] = mapped_column(Integer)
    cache_hit: Mapped[float] = mapped_column(Float)
    gpu_util: Mapped[float] = mapped_column(Float)
    saved_today: Mapped[float] = mapped_column(Float)
    payload: Mapped[dict] = mapped_column(JSON)  # full snapshot


class Event(Base):
    """Alerts / scheduler actions / lifecycle events."""
    __tablename__ = "events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ts: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, index=True)
    severity: Mapped[str] = mapped_column(String(16))
    source: Mapped[str] = mapped_column(String(64))
    title: Mapped[str] = mapped_column(String(256))


class RequestLog(Base):
    """Gateway request log — decision + latency + cost per request."""
    __tablename__ = "request_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ts: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, index=True)
    path: Mapped[str] = mapped_column(String(16))     # exact | semantic | gpu
    tier: Mapped[str] = mapped_column(String(16))
    latency_ms: Mapped[float] = mapped_column(Float)
    cost_usd: Mapped[float] = mapped_column(Float)
