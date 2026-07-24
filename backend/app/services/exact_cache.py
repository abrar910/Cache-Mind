"""Exact cache service — Redis hash lookup with TTL, in-memory fallback.

If Redis is unavailable the service degrades to a process-local dict so the whole
backend still runs (spine-first). ``lookup``/``store`` are the only surface the
gateway needs; the storage backend is an implementation detail.
"""
from __future__ import annotations

import hashlib
import time
from typing import Optional

from app.config import settings


def _key(prompt: str) -> str:
    return "cm:exact:" + hashlib.sha256(prompt.strip().lower().encode()).hexdigest()[:24]


class ExactCache:
    def __init__(self) -> None:
        self._mem: dict[str, tuple[str, float]] = {}
        self._redis = None
        self.hits = 0
        self.misses = 0
        if settings.use_redis:
            try:
                import redis  # type: ignore

                self._redis = redis.Redis.from_url(settings.redis_url, decode_responses=True)
                self._redis.ping()
            except Exception:
                self._redis = None

    @property
    def backend(self) -> str:
        return "redis" if self._redis is not None else "in-memory"

    def lookup(self, prompt: str) -> Optional[str]:
        k = _key(prompt)
        if self._redis is not None:
            try:
                v = self._redis.get(k)
                self.hits += v is not None
                self.misses += v is None
                return v
            except Exception:
                pass
        entry = self._mem.get(k)
        if entry and entry[1] > time.time():
            self.hits += 1
            return entry[0]
        self.misses += 1
        return None

    def store(self, prompt: str, response: str, ttl_s: Optional[int] = None) -> None:
        k = _key(prompt)
        ttl = ttl_s or settings.exact_cache_ttl_s
        if self._redis is not None:
            try:
                self._redis.set(k, response, ex=ttl)
                return
            except Exception:
                pass
        self._mem[k] = (response, time.time() + ttl)

    @property
    def size(self) -> int:
        return len(self._mem)


exact_cache = ExactCache()
