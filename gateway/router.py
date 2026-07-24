"""Router — Smart Scheduling.

Two composable decisions:
  (a) query difficulty -> model tier   (RouteLLM-style; ML classifier lands in Phase 4)
  (b) session affinity + pod scoring -> which warm/healthy pod

The router is a list of pluggable *policies* so a surprise-task routing rule is a
new policy class, not surgery. Pod scoring already reads failure_risk from the
shared store — that's what makes scheduling coherent with predictive ops.
"""
from __future__ import annotations

import os
import re

from gateway.config import DIFFICULTY_TO_TIER, settings
from gateway.features import extract_features
from gateway.state.store import StateStore

_LABEL_TO_DIFFICULTY = {0: "easy", 1: "medium", 2: "hard"}
_MODEL_PATH = os.getenv("ROUTER_MODEL_PATH", "ml/models/router.pkl")


def _load_router_model():
    """Load the trained LightGBM difficulty classifier, or None to fall back to heuristic."""
    try:
        import joblib  # type: ignore
        bundle = joblib.load(_MODEL_PATH)
        return bundle["model"]
    except Exception:
        return None


_MODEL = _load_router_model()
ROUTER_MODE = "ml" if _MODEL is not None else "heuristic"

# --- (a) difficulty -> tier -----------------------------------------------------
_HARD = re.compile(r"\b(prove|derive|algorithm|optimize|architect|analy[sz]e|design|explain why|refactor|debug)\b", re.I)
_CODE_MATH = re.compile(r"[{}();=]|\bdef\b|\bclass\b|\d+\s*[+\-*/^]\s*\d+")


def _heuristic_difficulty(prompt: str) -> str:
    tokens = len(prompt.split())
    if tokens <= 6 and not _CODE_MATH.search(prompt):
        return "easy"
    if _HARD.search(prompt) or tokens > 60 or _CODE_MATH.search(prompt):
        return "hard"
    return "medium"


def classify_difficulty(prompt: str) -> str:
    """ML classifier when the trained model is present; heuristic fallback otherwise."""
    if _MODEL is not None:
        try:
            label = int(_MODEL.predict([extract_features(prompt)])[0])
            return _LABEL_TO_DIFFICULTY.get(label, "medium")
        except Exception:
            pass
    return _heuristic_difficulty(prompt)


def difficulty_to_tier(difficulty: str) -> str:
    return DIFFICULTY_TO_TIER.get(difficulty, "standard")


# --- (b) pod scoring ------------------------------------------------------------
def score_pod(store: StateStore, conversation_id: str, pod: dict) -> float:
    """score = a*affinity - b*queue_depth - c*failure_risk (higher is better)."""
    affinity = store.affinity(conversation_id, pod["id"]) if conversation_id else 0.0
    return (
        settings.score_affinity_weight * affinity
        - settings.score_queue_weight * pod["queue_depth"]
        - settings.score_failure_weight * pod["failure_risk"]
    )


def select_pod(store: StateStore, candidates: list[dict], conversation_id: str = "") -> dict:
    """Pick the best pod in a tier. Honors session affinity unless the warm pod is
    over its queue SLA or at risk — reliability beats locality."""
    if not candidates:
        raise RuntimeError("no candidate pods available")

    # Prefer the warm pod if it is healthy and under SLA (KV-locality reuse).
    warm_id = store.get_warm_pod(conversation_id) if conversation_id else None
    if warm_id:
        warm = next((p for p in candidates if p["id"] == warm_id), None)
        if (
            warm
            and warm["queue_depth"] < settings.queue_depth_sla
            and warm["failure_risk"] < settings.failure_risk_reroute_threshold
        ):
            return warm

    # Otherwise pick the highest-scoring pod.
    return max(candidates, key=lambda p: score_pod(store, conversation_id, p))
