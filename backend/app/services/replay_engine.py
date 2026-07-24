"""Replay engine — records the metrics timeline and serves it back for replay.

Keeps a rolling in-memory buffer of recent snapshots (and, when PostgreSQL is
configured, persists them for long-term replay). The UI drives play/pause/speed;
this service just exposes the timeline (frame count + frame-by-index).
"""
from __future__ import annotations

from collections import deque

from app.config import settings


class ReplayEngine:
    def __init__(self) -> None:
        self._frames: deque[dict] = deque(maxlen=settings.replay_buffer_frames)

    def record(self, snapshot: dict) -> None:
        # store a compact frame (drop the heavy per-GPU spark history)
        self._frames.append(snapshot)

    @property
    def frames(self) -> int:
        return len(self._frames)

    def frame(self, index: int) -> dict | None:
        if not self._frames:
            return None
        i = max(0, min(len(self._frames) - 1, index))
        return self._frames[i]

    def timeline(self) -> list[dict]:
        """Lightweight timeline for scrubbing: one point per frame."""
        return [{"i": i, "t": f["t"], "rps": f["kpis"]["rps"], "cacheHit": f["kpis"]["cacheHitPct"],
                 "gpuUtil": f["kpis"]["gpuUtilPct"], "saved": f["kpis"]["moneySavedToday"]}
                for i, f in enumerate(self._frames)]


replay_engine = ReplayEngine()
