"""Cost-aware router.

Classifies a request's difficulty [0..1] and maps it to the cheapest capable tier.
``classify_difficulty`` is a light heuristic today; swapping in the trained LightGBM
model (``ml/``) is a one-function change. The synthetic engine drives a *fleet-level*
difficulty signal for the dashboard; this service handles real per-request routing.
"""
from __future__ import annotations

from app.config import settings

TIERS = ("Economy", "Standard", "Premium")

_HARD_WORDS = ("explain", "analyze", "prove", "derive", "design", "compare", "why", "how")


def classify_difficulty(prompt: str) -> float:
    """Heuristic difficulty score in [0, 1] from length + reasoning cues."""
    if not prompt:
        return 0.1
    length = min(1.0, len(prompt) / 400.0)
    hard = sum(w in prompt.lower() for w in _HARD_WORDS) / len(_HARD_WORDS)
    return round(min(1.0, 0.25 * length + 0.75 * hard + 0.05), 3)


def route(difficulty: float) -> str:
    """Map difficulty → cheapest capable tier."""
    if difficulty < settings.difficulty_economy_max:
        return "Economy"
    if difficulty < settings.difficulty_standard_max:
        return "Premium" if difficulty > 0.85 else "Standard"
    return "Premium"


def distribution(difficulty: float) -> list[dict]:
    """Illustrative traffic split by tier, nudged by the current difficulty signal."""
    economy = max(30, min(64, round(50 - (difficulty - 0.35) * 40)))
    standard = round((100 - economy) * 0.68)
    premium = 100 - economy - standard
    return [
        {"tier": "Economy", "pct": economy},
        {"tier": "Standard", "pct": standard},
        {"tier": "Premium", "pct": premium},
    ]
