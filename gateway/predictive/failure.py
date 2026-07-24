"""Failure predictor — Predictive Ops #2.

Reads (simulated) DCGM telemetry per pod, scores a failure probability with the
trained model, and writes it to the shared store as `failure_risk`. The router then
reads that risk in its pod score and drains traffic off at-risk pods *before* they
fail — this is what makes scheduling coherent with operational health.

Risk is smoothed with an EMA so the "pod goes red" transition is stable, not jittery.
"""
from __future__ import annotations

import os
import random

from gateway.state.store import StateStore
from ml.data.gen_telemetry import FEATURE_NAMES, sample_telemetry

_MODEL_PATH = os.getenv("FAILURE_MODEL_PATH", "ml/models/failure.pkl")


def _load_model():
    try:
        import joblib  # type: ignore
        return joblib.load(_MODEL_PATH)["model"]
    except Exception:
        return None


class FailurePredictor:
    def __init__(self, store: StateStore, ema_alpha: float = 0.35) -> None:
        self._store = store
        self._model = _load_model()
        self.enabled = self._model is not None
        self._rng = random.Random()
        self._alpha = ema_alpha
        self._ema: dict[str, float] = {}

    def _raw_risk(self, feats: list[float]) -> float:
        if self._model is not None:
            return float(self._model.predict_proba([feats])[0][1])
        # heuristic fallback: crude normalized blend if the model is missing
        temp, _util, power, ecc, xid, mem = feats
        return max(0.0, min(1.0, 0.02 * (temp - 62) + 0.06 * ecc + 0.15 * xid + 0.3 * (mem - 0.5)))

    def step(self) -> None:
        """One prediction sweep over all pods. Call on a timer."""
        for pod in self._store.pods.values():
            feats = sample_telemetry(bool(pod.get("_degrading")), self._rng)
            raw = self._raw_risk(feats)
            prev = self._ema.get(pod["id"], raw)
            risk = self._alpha * raw + (1 - self._alpha) * prev
            self._ema[pod["id"]] = risk
            self._store.set_pod_failure_risk(pod["id"], risk)
            # expose latest telemetry for the dashboard / debugging
            pod["telemetry"] = dict(zip(FEATURE_NAMES, feats))
