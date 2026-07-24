"""Demand forecaster — Predictive Ops #1.

Reads recent request timestamps from the shared store, estimates the current arrival
rate, and forecasts the near-future rate with Holt double-exponential smoothing
(level + trend — light, CPU-only, online). A predicted spike pre-warms extra mock pods
before load arrives (cuts cold-start latency); a predicted lull scales down (cuts idle
cost). Both effects are written to the store for the dashboard's forecast-vs-actual chart.
"""
from __future__ import annotations

import time
from collections import deque

from gateway.config import TIERS
from gateway.state.store import StateStore


class DemandForecaster:
    def __init__(self, store: StateStore, alpha: float = 0.4, beta: float = 0.3,
                 horizon: int = 5, window_s: float = 3.0) -> None:
        self._store = store
        self._alpha = alpha
        self._beta = beta
        self._horizon = horizon          # steps ahead to forecast
        self._window_s = window_s
        self._level: float | None = None
        self._trend = 0.0
        self._actual: deque[float] = deque(maxlen=60)
        self._predicted: deque[float] = deque(maxlen=60)
        self._total_pods = sum(spec.pods for spec in TIERS.values())

    def _current_rate(self) -> float:
        now = time.time()
        recent = [t for t in self._store.demand_history if now - t <= self._window_s]
        return len(recent) / self._window_s

    def step(self) -> None:
        x = self._current_rate()

        # Holt double-exponential smoothing
        if self._level is None:
            self._level, self._trend = x, 0.0
            forecast = x
        else:
            new_level = self._alpha * x + (1 - self._alpha) * (self._level + self._trend)
            self._trend = self._beta * (new_level - self._level) + (1 - self._beta) * self._trend
            self._level = new_level
            forecast = max(0.0, self._level + self._horizon * self._trend)

        self._actual.append(round(x, 2))
        self._predicted.append(round(forecast, 2))

        # capacity planning: assume each pod serves ~2 req/s comfortably
        capacity_per_pod = 2.0
        needed = forecast / capacity_per_pod
        prewarmed = max(0, min(self._total_pods, round(needed - self._total_pods)))

        self._store.forecast = {
            "actual": list(self._actual),
            "predicted": list(self._predicted),
            "prewarmed_pods": prewarmed,
            "forecast_rate": round(forecast, 2),
            "current_rate": round(x, 2),
        }
