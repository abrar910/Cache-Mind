"""Central, tunable configuration for CacheMind.

Every magic number the demo depends on lives here so we can tune the story
(savings, latency gaps, thresholds) from one place instead of hunting through code.
"""
from __future__ import annotations

import os
from dataclasses import dataclass, field


@dataclass(frozen=True)
class TierSpec:
    """One model tier of the mock GPU pool.

    Latency/cost numbers are *illustrative* placeholders anchored to published
    GPU-inference pricing (see benchmarks/latency_cost.md). What matters for the
    savings math is the *relative* gap between nano and premium, not the absolutes.
    """
    name: str
    latency_min_s: float
    latency_max_s: float
    cost_per_1k_tokens: float
    pods: int  # how many mock pods of this tier to spin up


# --- Model tiers (nano = cheap/fast, premium = expensive/slow) ---
TIERS: dict[str, TierSpec] = {
    "nano":     TierSpec("nano",     0.3, 0.8, 0.0002, pods=3),
    "standard": TierSpec("standard", 1.0, 2.0, 0.0006, pods=2),
    "premium":  TierSpec("premium",  3.0, 6.0, 0.0030, pods=2),
}

# The baseline (what a naive gateway does): everything to premium, no cache.
BASELINE_TIER = "premium"

# difficulty -> tier mapping used by the router
DIFFICULTY_TO_TIER = {"easy": "nano", "medium": "standard", "hard": "premium"}


@dataclass(frozen=True)
class Settings:
    # --- Semantic cache ---
    # 0.85 balances recall (catches real paraphrases: 0.96, 0.89) against precision
    # (unrelated pairs sit near 0.0, huge margin). Tune up toward 0.93 for max precision.
    semantic_threshold: float = 0.85          # cosine sim >= this => cache hit
    embed_model: str = "all-MiniLM-L6-v2"
    faiss_index_path: str = "data/faiss.index"

    # --- Exact cache ---
    exact_cache_ttl_s: int = 3600

    # --- Router / pod scoring: score = a*affinity - b*queue - c*failure_risk ---
    score_affinity_weight: float = 1.0        # alpha
    score_queue_weight: float = 0.15          # beta
    score_failure_weight: float = 2.0         # gamma
    affinity_decay_s: float = 120.0           # session warmth half-life-ish
    queue_depth_sla: int = 8                  # don't chase locality past this

    # --- Failure predictor ---
    failure_risk_reroute_threshold: float = 0.6

    # --- State store ---
    redis_url: str = field(default_factory=lambda: os.getenv("REDIS_URL", "redis://localhost:6379/0"))
    use_redis: bool = field(default_factory=lambda: os.getenv("USE_REDIS", "false").lower() == "true")

    # --- Timeseries ring buffer length (points kept for dashboard charts) ---
    timeseries_maxlen: int = 120

    # --- CORS: dashboard origin ---
    dashboard_origin: str = field(default_factory=lambda: os.getenv("DASHBOARD_ORIGIN", "http://localhost:3000"))


settings = Settings()


def estimate_tokens(text: str) -> int:
    """Cheap token estimate (~4 chars/token) — good enough for cost math in a demo."""
    return max(1, len(text) // 4)
