"""Stateful synthetic metric engine.

A ``Signal`` is one telemetry channel that evolves like real production metrics:

* **seasonality** — a slow sinusoid (daily-ish load curve),
* **trend/noise** — a momentum random-walk (smooth, not flat white noise),
* **spikes** — occasional bursts that fire probabilistically,
* **recovery** — spikes decay back to baseline.

Randomness is *seeded and stateful* (a walk with momentum), never a raw per-value
``random()`` — so every reading is a smooth continuation of the last, exactly like
DCGM/Prometheus telemetry. Swap a ``Signal`` for a real gauge read and nothing
downstream changes.
"""
from __future__ import annotations

import math
import random


class Signal:
    def __init__(
        self,
        base: float,
        *,
        season_amp: float = 0.0,
        season_period: float = 120.0,
        noise: float = 0.0,
        lo: float = 0.0,
        hi: float = 100.0,
        seed: int = 0,
        spike_prob: float = 0.0,   # per-second probability of a spike starting
        spike_mag: float = 0.0,
        recovery: float = 0.05,    # fraction of the spike that decays each tick
        momentum: float = 0.82,
        smooth: float = 3.0,       # how fast value chases its target
    ) -> None:
        self.base = base
        self.season_amp = season_amp
        self.season_period = season_period
        self.noise = noise
        self.lo, self.hi = lo, hi
        self.momentum = momentum
        self.recovery = recovery
        self.spike_prob = spike_prob
        self.spike_mag = spike_mag
        self.smooth = smooth
        self.rng = random.Random((seed * 7919 + int(base * 13)) & 0xFFFFFFFF)
        self.phase = self.rng.random() * math.tau
        self.value = base
        self._vel = 0.0
        self._spike = 0.0

    def step(self, t: float, dt: float) -> float:
        seasonal = math.sin(t / self.season_period + self.phase) * self.season_amp
        # momentum random-walk noise (smooth, correlated in time)
        self._vel = self._vel * self.momentum + self.rng.uniform(-1, 1) * self.noise * (1 - self.momentum)
        # spike lifecycle: fire occasionally, then recover
        if self._spike <= 0.01 and self.rng.random() < self.spike_prob * dt:
            self._spike = self.spike_mag
        self._spike *= (1 - self.recovery)
        target = self.base + seasonal + self._vel + self._spike
        self.value += (target - self.value) * min(1.0, dt * self.smooth)
        self.value = max(self.lo, min(self.hi, self.value))
        return self.value
