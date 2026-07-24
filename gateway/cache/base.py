"""CacheBackend interface — the seam that keeps caching modular.

A new cache type (exact, semantic, or a surprise-task 3rd kind) just implements
this interface and gets plugged into the pipeline. No other module changes.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Optional


@dataclass
class CacheHit:
    response: str
    kind: str          # "exact" | "semantic"
    similarity: float  # 1.0 for exact, cosine sim for semantic


class CacheBackend(ABC):
    #: short label used in the x-cachemind header and metrics
    kind: str = "base"

    @abstractmethod
    def lookup(self, prompt: str) -> Optional[CacheHit]:
        """Return a CacheHit if this prompt can be served from cache, else None."""

    @abstractmethod
    def store(self, prompt: str, response: str) -> None:
        """Remember a prompt/response pair for future lookups."""
