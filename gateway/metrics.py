"""Prometheus metrics — the infra-grade credibility layer and demo-safety fallback.

If the React dashboard ever misbehaves, these same numbers are visible in Grafana.
"""
from __future__ import annotations

from prometheus_client import Counter, Gauge, Histogram

requests_total = Counter(
    "cachemind_requests_total", "Total requests", ["cache", "tier"]
)
cache_hits_total = Counter(
    "cachemind_cache_hits_total", "Cache hits", ["type"]
)
cost_usd_total = Counter(
    "cachemind_cost_usd_total", "Cumulative actual GPU cost (USD)"
)
cost_saved_usd_total = Counter(
    "cachemind_cost_saved_usd_total", "Cumulative cost saved vs baseline (USD)"
)
latency_seconds = Histogram(
    "cachemind_latency_seconds", "Request latency (s)",
    buckets=(0.01, 0.05, 0.1, 0.3, 0.6, 1, 2, 4, 6, 10),
)
pod_failure_risk = Gauge(
    "cachemind_pod_failure_risk", "Predicted failure risk per pod", ["pod"]
)
queue_depth = Gauge(
    "cachemind_queue_depth", "Live queue depth per pod", ["pod"]
)
