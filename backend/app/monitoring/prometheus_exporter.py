"""Prometheus exporter — mirrors the live snapshot into prometheus_client gauges.

Exposes enterprise metrics at ``/metrics`` so any Prometheus server can scrape the
same telemetry the dashboard shows. Updated from each engine snapshot.
"""
from __future__ import annotations

from prometheus_client import CollectorRegistry, Gauge, generate_latest

REGISTRY = CollectorRegistry()

# cluster-level gauges
cache_hit_ratio = Gauge("cachemind_cache_hit_ratio", "Overall cache hit ratio (%)", registry=REGISTRY)
semantic_cache_hit = Gauge("cachemind_semantic_cache_hit", "Semantic cache hit ratio (%)", registry=REGISTRY)
requests_total = Gauge("cachemind_requests_per_sec", "Requests per second", registry=REGISTRY)
latency_p50 = Gauge("cachemind_latency_p50_ms", "Latency p50 (ms)", registry=REGISTRY)
latency_p95 = Gauge("cachemind_latency_p95_ms", "Latency p95 (ms)", registry=REGISTRY)
cost_saved = Gauge("cachemind_cost_saved_usd_today", "Cost saved today (USD)", registry=REGISTRY)

# per-GPU gauges (labelled by gpu id)
gpu_utilization = Gauge("cachemind_gpu_utilization", "GPU utilization (%)", ["gpu"], registry=REGISTRY)
gpu_temperature = Gauge("cachemind_gpu_temperature", "GPU temperature (°C)", ["gpu"], registry=REGISTRY)
gpu_power = Gauge("cachemind_gpu_power_watts", "GPU power draw (W)", ["gpu"], registry=REGISTRY)
gpu_queue = Gauge("cachemind_gpu_queue", "GPU queue depth", ["gpu"], registry=REGISTRY)
gpu_memory = Gauge("cachemind_gpu_memory", "GPU memory utilization (%)", ["gpu"], registry=REGISTRY)

# router distribution (labelled by tier)
router_distribution = Gauge("cachemind_router_distribution", "Traffic share by tier (%)", ["tier"], registry=REGISTRY)


def update(snapshot: dict) -> None:
    k = snapshot["kpis"]
    cache_hit_ratio.set(k["cacheHitPct"])
    semantic_cache_hit.set(k["semanticHitPct"])
    requests_total.set(k["rps"])
    latency_p50.set(k["p50"])
    latency_p95.set(k["p95"])
    cost_saved.set(k["moneySavedToday"])
    for g in snapshot["gpus"]:
        gpu_utilization.labels(gpu=g["id"]).set(g["utilPct"])
        gpu_temperature.labels(gpu=g["id"]).set(g["tempC"])
        gpu_power.labels(gpu=g["id"]).set(g["powerW"])
        gpu_queue.labels(gpu=g["id"]).set(g["queue"])
        gpu_memory.labels(gpu=g["id"]).set(g["memPct"])
    for d in snapshot["router"]["dist"]:
        router_distribution.labels(tier=d["tier"]).set(d["pct"])


def render() -> bytes:
    return generate_latest(REGISTRY)
