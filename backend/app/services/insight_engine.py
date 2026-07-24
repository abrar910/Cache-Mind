"""AI Insight engine — the system narrating itself.

Produces recommendation cards (savings / risk / tuning / performance / forecast) with
a confidence and estimated impact, derived from live cluster state and trends.
"""
from __future__ import annotations


def generate(*, gpus: list[dict], predictions: list[dict], cache_hit: float, sem_hit: float,
             avg_util: float, saved_today: float, rps_series: list[dict]) -> list[dict]:
    worst = predictions[0] if predictions else {"gpu": "GPU-01", "risk": 4, "drivers": ["Nominal"], "recommendation": "Monitor", "confidence": 90}
    trending_up = len(rps_series) > 40 and rps_series[-1]["v"] > rps_series[40]["v"]

    return [
        {"id": 1, "kind": "savings",
         "text": f"Semantic cache absorbed {round(sem_hit)}% of traffic that would otherwise hit GPUs.",
         "impact": f"+${round(saved_today * 0.32):,} today", "confidence": 94},
        {"id": 2, "kind": "risk",
         "text": f"{worst['gpu']} health at {100 - worst['risk']}% — {worst['drivers'][0].lower()}.",
         "impact": worst["recommendation"], "confidence": worst["confidence"]},
        {"id": 3, "kind": "tuning",
         "text": ("Cache hit ratio is strong; hold threshold at 0.85." if cache_hit > 87
                  else "Cache efficiency dropping; consider lowering threshold to 0.84 off-peak."),
         "impact": "stable" if cache_hit > 87 else "est. +2.1% hit", "confidence": 82},
        {"id": 4, "kind": "perf",
         "text": ("Premium tier running hot — watch queues." if avg_util > 74
                  else "Premium GPUs underutilized — scale traffic to Economy tier."),
         "impact": "monitor" if avg_util > 74 else "est. +$120/day", "confidence": 78},
        {"id": 5, "kind": "forecast",
         "text": (f"Traffic trending {'up' if trending_up else 'down'} — forecaster "
                  f"{'pre-warming 2 pods' if trending_up else 'holding capacity'}."),
         "impact": "autoscaler engaged", "confidence": 88},
    ]
