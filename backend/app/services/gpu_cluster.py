"""Synthetic GPU cluster — a fleet of GPU simulators.

Each GPU evolves utilization/memory via ``Signal`` and derives temperature, power,
fan, ECC and queue from load + a health/risk state machine that occasionally
degrades a non-Economy GPU (rising risk → draining → critical) and then recovers
once the scheduler drains it. Mirrors NVIDIA DCGM telemetry field-for-field, so a
real DCGM exporter can replace ``GpuSimulator.snapshot()`` with zero UI change.
"""
from __future__ import annotations

import random
from collections import deque

from app.config import settings
from app.services.synthetic_engine import Signal

TIER_MODEL = {"Economy": "L4 · 7B", "Standard": "A100 · 34B", "Premium": "H100 · 120B"}
POWER_CAP = {"Economy": 300, "Standard": 400, "Premium": 700}
MEM_TOTAL = {"Economy": 24, "Standard": 40, "Premium": 80}

FLEET: list[tuple[str, str, str]] = [
    ("GPU-01", "node-a", "Economy"),
    ("GPU-02", "node-a", "Economy"),
    ("GPU-03", "node-b", "Economy"),
    ("GPU-04", "node-b", "Standard"),
    ("GPU-05", "node-c", "Standard"),
    ("GPU-06", "node-c", "Standard"),
    ("GPU-07", "node-d", "Premium"),
    ("GPU-08", "node-d", "Premium"),
]


class GpuSimulator:
    def __init__(self, gpu_id: str, node: str, tier: str, seed: int) -> None:
        self.id = gpu_id
        self.node = node
        self.tier = tier
        self.util = Signal(56 + seed, season_amp=11, season_period=55, noise=7, lo=5, hi=99,
                           seed=seed, spike_prob=0.02, spike_mag=22)
        self.mem = Signal(46, season_amp=8, season_period=70, noise=6, lo=22, hi=96, seed=seed + 11)
        self.rng = random.Random(seed * 97 + 3)
        self.risk = 0.05
        self.degrading = False
        self.degrade_timer = self.rng.uniform(60, 200)
        self._hist: deque[int] = deque([56 + seed] * 24, maxlen=24)

    def step(self, t: float, dt: float) -> dict:
        util = self.util.step(t, dt)
        mem = self.mem.step(t, dt)

        # health/risk state machine: degrade → critical → drained → recover
        self.degrade_timer -= dt
        if self.degrade_timer <= 0 and not self.degrading and self.tier != "Economy":
            self.degrading = True
            self.degrade_timer = self.rng.uniform(40, 90)
        if self.degrading:
            self.risk = min(0.97, self.risk + dt * 0.03)
            if self.risk > 0.85:
                self.degrading = False  # scheduler drains it → recovery
        else:
            self.risk = max(0.03, self.risk - dt * 0.02)

        cap = POWER_CAP[self.tier]
        temp = 52 + util * 0.16 + self.risk * 26
        power = cap * 0.34 + (util / 100) * cap * 0.52 + self.risk * 40
        fan = min(100.0, 40 + temp * 0.5 + self.risk * 20)
        ecc = round(self.risk * 30) if self.risk > 0.4 else 0
        queue = max(0, round((util - 72) / 8))
        status = ("critical" if self.risk >= 0.8 else "draining" if self.risk >= 0.55
                  else "busy" if util > 82 else "idle" if util < 12 else "healthy")
        self._hist.append(round(util))

        return {
            "id": self.id, "node": self.node, "tier": self.tier, "model": TIER_MODEL[self.tier],
            "status": status, "utilPct": round(util), "memPct": round(mem), "memTotalGb": MEM_TOTAL[self.tier],
            "tempC": round(temp), "powerW": round(power), "powerCapW": cap, "fanPct": round(fan),
            "queue": queue, "activeJobs": min(8, round(util / 14)), "eccErrors": ecc,
            "xidCount": 1 if ecc > 20 else 0, "healthPct": round((1 - self.risk) * 100),
            "costPerHr": settings.tier_cost_per_hr[self.tier], "spark": list(self._hist),
        }


class GpuCluster:
    """The fleet. ``step`` advances every GPU and returns their DCGM-style snapshots."""

    def __init__(self) -> None:
        self.gpus = [GpuSimulator(gid, node, tier, i) for i, (gid, node, tier) in enumerate(FLEET[: settings.gpu_count])]

    def step(self, t: float, dt: float) -> list[dict]:
        return [g.step(t, dt) for g in self.gpus]
