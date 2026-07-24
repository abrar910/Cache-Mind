"""Redis connection helper — returns a live client or ``None`` (graceful fallback).

Exact cache and pub/sub use this. Everything degrades to in-memory when Redis is down.
"""
from __future__ import annotations

from app.config import settings


def get_redis():
    if not settings.use_redis:
        return None
    try:
        import redis  # type: ignore

        client = redis.Redis.from_url(settings.redis_url, decode_responses=True)
        client.ping()
        return client
    except Exception:
        return None
