"""Shared state store — THE control-loop hub.

Every subsystem (cache, router, mock pool, forecaster, failure predictor) reads
and writes here. Because they share one coherent view of the world, decisions are
globally consistent instead of four smart-but-blind modules fighting each other.
That coherence is the novelty of CacheMind.

Backend: in-memory (authoritative, demo-safe) with an optional Redis mirror for
the exact-cache key/value so the "shared state store (Redis)" story is real when
the container is up. If Redis is down, everything still works in-memory.
"""
from __future__ import annotations

import statistics
import time
from collections import deque
from threading import RLock
from typing import Any, Optional

from gateway.config import settings


class StateStore:
    def __init__(self) -> None:
        self._lock = RLock()

        # --- counters ---
        self.requests_total = 0
        self.exact_hits = 0
        self.semantic_hits = 0
        self.misses = 0
        self.tier_counts: dict[str, int] = {}

        # --- cost ledger (the money story) ---
        self.total_cost_usd = 0.0     # what we actually "spent"
        self.total_saved_usd = 0.0    # baseline cost - actual cost, summed

        # --- latency samples (ms) for p95 ---
        self._latencies: deque[float] = deque(maxlen=1000)
        self._baseline_latencies: deque[float] = deque(maxlen=1000)

        # --- session -> pod affinity map: conv_id -> (pod_id, last_ts) ---
        self.session_pod: dict[str, tuple[str, float]] = {}

        # --- pod health, owned here so router + failure predictor share it ---
        # pod_id -> {id, tier, queue_depth, failure_risk, status, warm_sessions}
        self.pods: dict[str, dict[str, Any]] = {}

        # --- demand history (request timestamps) for the forecaster ---
        self.demand_history: deque[float] = deque(maxlen=5000)

        # --- forecast output, written by the forecaster ---
        self.forecast: dict[str, Any] = {"actual": [], "predicted": [], "prewarmed_pods": 0}

        # --- timeseries ring buffers for dashboard charts ---
        self._ts: deque[dict[str, float]] = deque(maxlen=settings.timeseries_maxlen)
        self._start = time.time()

        # --- recent request decisions (for the live request timeline) ---
        self._recent: deque[dict[str, Any]] = deque(maxlen=24)

        # --- exact-cache kv (mirrored to Redis when available) ---
        self._kv: dict[str, dict[str, Any]] = {}
        self._redis = _try_redis()

    # ---------------------------------------------------------------- kv (exact cache)
    def kv_get(self, key: str) -> Optional[dict[str, Any]]:
        with self._lock:
            if self._redis is not None:
                try:
                    import json
                    raw = self._redis.get(key)
                    return json.loads(raw) if raw else None
                except Exception:
                    pass
            return self._kv.get(key)

    def kv_set(self, key: str, value: dict[str, Any], ttl_s: Optional[int] = None) -> None:
        with self._lock:
            self._kv[key] = value
            if self._redis is not None:
                try:
                    import json
                    self._redis.set(key, json.dumps(value), ex=ttl_s)
                except Exception:
                    pass

    # ---------------------------------------------------------------- pods
    def register_pod(self, pod: dict[str, Any]) -> None:
        with self._lock:
            self.pods[pod["id"]] = pod

    def set_pod_failure_risk(self, pod_id: str, risk: float) -> None:
        with self._lock:
            if pod_id in self.pods:
                self.pods[pod_id]["failure_risk"] = round(risk, 4)
                self.pods[pod_id]["status"] = (
                    "at_risk" if risk >= settings.failure_risk_reroute_threshold else "healthy"
                )

    # ---------------------------------------------------------------- affinity
    def get_warm_pod(self, conversation_id: str) -> Optional[str]:
        with self._lock:
            entry = self.session_pod.get(conversation_id)
            return entry[0] if entry else None

    def set_warm_pod(self, conversation_id: str, pod_id: str) -> None:
        with self._lock:
            self.session_pod[conversation_id] = (pod_id, time.time())

    def affinity(self, conversation_id: str, pod_id: str) -> float:
        """1.0 right after a hit, decaying toward 0 over affinity_decay_s."""
        with self._lock:
            entry = self.session_pod.get(conversation_id)
            if not entry or entry[0] != pod_id:
                return 0.0
            age = time.time() - entry[1]
            return max(0.0, 1.0 - age / settings.affinity_decay_s)

    # ---------------------------------------------------------------- request accounting
    def record_request(
        self,
        *,
        outcome: str,             # "exact" | "semantic" | "miss"
        tier: Optional[str],
        actual_cost: float,
        baseline_cost: float,
        actual_latency_ms: float,
        baseline_latency_ms: float,
        pod_id: Optional[str] = None,
    ) -> float:
        """Record one request, update the ledger, return $ saved for this request."""
        with self._lock:
            self.requests_total += 1
            self.demand_history.append(time.time())

            if outcome == "exact":
                self.exact_hits += 1
            elif outcome == "semantic":
                self.semantic_hits += 1
            else:
                self.misses += 1
            if tier:
                self.tier_counts[tier] = self.tier_counts.get(tier, 0) + 1

            saved = max(0.0, baseline_cost - actual_cost)
            self.total_cost_usd += actual_cost
            self.total_saved_usd += saved

            self._latencies.append(actual_latency_ms)
            self._baseline_latencies.append(baseline_latency_ms)

            self._ts.append({
                "t": round(time.time() - self._start, 1),
                "hit_rate": self._hit_rate(),
                "cost_saved": round(self.total_saved_usd, 4),
                "cost": round(self.total_cost_usd, 6),        # cumulative actual $ (the "with" curve)
                "baseline": round(self.total_cost_usd + self.total_saved_usd, 6),  # cumulative naive $ ("without")
            })

            # newest-first feed of what the control loop just decided
            decision = "exact" if outcome == "exact" else "semantic" if outcome == "semantic" else "gpu"
            self._recent.append({
                "id": self.requests_total,
                "decision": decision,
                "tier": tier or "—",
                "latency": round(actual_latency_ms, 1),
                "cost": round(actual_cost, 4),
                "cache": "exact" if outcome == "exact" else "semantic ≥ 0.85" if outcome == "semantic" else "miss",
                "gpu": pod_id or "—",
                "reason": (
                    "byte-identical match" if outcome == "exact"
                    else "similarity ≥ 0.85" if outcome == "semantic"
                    else f"{tier} · cheapest capable tier"
                ),
            })
            return saved

    # ---------------------------------------------------------------- derived
    def _hit_rate(self) -> float:
        hits = self.exact_hits + self.semantic_hits
        return round(hits / self.requests_total, 4) if self.requests_total else 0.0

    def _requests_per_sec(self, window_s: float = 5.0) -> float:
        now = time.time()
        recent = [t for t in self.demand_history if now - t <= window_s]
        return round(len(recent) / window_s, 2)

    @staticmethod
    def _p95(samples: deque[float]) -> float:
        if not samples:
            return 0.0
        data = sorted(samples)
        idx = min(len(data) - 1, int(round(0.95 * (len(data) - 1))))
        return round(data[idx], 1)

    # ---------------------------------------------------------------- snapshot (GET /state)
    def snapshot(self) -> dict[str, Any]:
        with self._lock:
            return {
                "version": 1,
                "timestamp": time.time(),
                "summary": {
                    "total_saved_usd": round(self.total_saved_usd, 4),
                    "total_cost_usd": round(self.total_cost_usd, 4),
                    "cache_hit_rate": self._hit_rate(),
                    "requests_total": self.requests_total,
                    "requests_per_sec": self._requests_per_sec(),
                    "p95_latency_ms": self._p95(self._latencies),
                    "p95_baseline_ms": self._p95(self._baseline_latencies),
                },
                "tiers": dict(self.tier_counts),
                "pods": list(self.pods.values()),
                "cache": {
                    "exact_hits": self.exact_hits,
                    "semantic_hits": self.semantic_hits,
                    "misses": self.misses,
                },
                "forecast": self.forecast,
                "timeseries": {
                    "points": list(self._ts),
                },
                "recent": list(reversed(self._recent)),  # newest first
            }


def _try_redis():
    """Return a live Redis client, or None to fall back to in-memory."""
    if not settings.use_redis:
        return None
    try:
        import redis
        client = redis.Redis.from_url(settings.redis_url, decode_responses=True)
        client.ping()
        return client
    except Exception:
        return None


# single shared instance for the whole gateway process
store = StateStore()
