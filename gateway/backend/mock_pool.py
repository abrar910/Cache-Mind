"""Mock GPU backend — lets us demo with zero GPUs.

A pool of simulated pods across 3 tiers. A "request" is just an asyncio.sleep for
the tier's latency plus a per-token charge. Each pod tracks live queue depth so the
router has a real load signal, and pods can silently degrade to feed the failure
predictor.
"""
from __future__ import annotations

import asyncio
import random
import time
from dataclasses import dataclass, field

from gateway.config import TIERS, estimate_tokens
from gateway.state.store import StateStore


@dataclass
class PodResult:
    pod_id: str
    tier: str
    latency_ms: float
    cost_usd: float
    tokens: int


class MockPool:
    def __init__(self, store: StateStore) -> None:
        self.store = store
        self._create_pods()

    def _create_pods(self) -> None:
        for tier, spec in TIERS.items():
            for i in range(1, spec.pods + 1):
                pod_id = f"{tier}-{i}"
                # pod health lives in the shared store so router + failure predictor share it
                self.store.register_pod({
                    "id": pod_id,
                    "tier": tier,
                    "queue_depth": 0,
                    "failure_risk": 0.0,
                    "status": "healthy",
                    "warm_sessions": 0,
                    # hidden true-degradation flag used only to generate telemetry
                    "_degrading": False,
                })

    def pods_for_tier(self, tier: str) -> list[dict]:
        return [p for p in self.store.pods.values() if p["tier"] == tier]

    def all_pods(self) -> list[dict]:
        return list(self.store.pods.values())

    async def infer(self, pod_id: str, prompt: str, response_tokens: int = 128) -> PodResult:
        """Simulate running inference on a specific pod."""
        pod = self.store.pods[pod_id]
        tier = pod["tier"]
        spec = TIERS[tier]

        tokens = estimate_tokens(prompt) + response_tokens
        # a degrading pod runs slower — this shows up in latency and telemetry
        slowdown = 1.6 if pod.get("_degrading") else 1.0
        latency_s = random.uniform(spec.latency_min_s, spec.latency_max_s) * slowdown

        pod["queue_depth"] += 1
        start = time.time()
        try:
            await asyncio.sleep(latency_s)
        finally:
            pod["queue_depth"] = max(0, pod["queue_depth"] - 1)

        cost = (tokens / 1000.0) * spec.cost_per_1k_tokens
        return PodResult(
            pod_id=pod_id,
            tier=tier,
            latency_ms=round((time.time() - start) * 1000, 1),
            cost_usd=cost,
            tokens=tokens,
        )

    def baseline_cost_and_latency(self, prompt: str, response_tokens: int = 128) -> tuple[float, float]:
        """What a naive gateway would cost/take: everything to premium, no cache.

        Latency is SAMPLED from the premium range (not its mean) so the recorded baseline
        reflects the true premium tail — this keeps the p95-vs-baseline comparison honest
        and apples-to-apples with CacheMind's own sampled latencies."""
        from gateway.config import BASELINE_TIER
        spec = TIERS[BASELINE_TIER]
        tokens = estimate_tokens(prompt) + response_tokens
        cost = (tokens / 1000.0) * spec.cost_per_1k_tokens
        latency_ms = random.uniform(spec.latency_min_s, spec.latency_max_s) * 1000
        return cost, latency_ms

    def degrade_random_pod(self) -> str | None:
        """Flip a healthy pod into a degrading state (demo: 'pod goes red')."""
        healthy = [p for p in self.store.pods.values() if not p.get("_degrading")]
        if not healthy:
            return None
        pod = random.choice(healthy)
        pod["_degrading"] = True
        return pod["id"]

    def heal_all(self) -> None:
        for p in self.store.pods.values():
            p["_degrading"] = False
            p["failure_risk"] = 0.0
            p["status"] = "healthy"
