"""Exact cache — normalized prompt -> SHA-256 -> key, backed by the shared store.

A hit is instant and costs zero backend compute. This is the cheapest win in the
whole system, so it runs first in the pipeline.
"""
from __future__ import annotations

import hashlib
import re
from typing import Optional

from gateway.cache.base import CacheBackend, CacheHit
from gateway.config import settings
from gateway.state.store import StateStore

_WS = re.compile(r"\s+")


def normalize(prompt: str) -> str:
    return _WS.sub(" ", prompt.strip().lower())


def prompt_key(prompt: str) -> str:
    return "exact:" + hashlib.sha256(normalize(prompt).encode("utf-8")).hexdigest()


class ExactCache(CacheBackend):
    kind = "exact"

    def __init__(self, store: StateStore) -> None:
        self._store = store  # underscore: avoid clashing with the store() interface method

    def lookup(self, prompt: str) -> Optional[CacheHit]:
        entry = self._store.kv_get(prompt_key(prompt))
        if entry and "response" in entry:
            return CacheHit(response=entry["response"], kind=self.kind, similarity=1.0)
        return None

    def store(self, prompt: str, response: str) -> None:  # type: ignore[override]
        self._store.kv_set(
            prompt_key(prompt),
            {"response": response, "prompt": prompt},
            ttl_s=settings.exact_cache_ttl_s,
        )
