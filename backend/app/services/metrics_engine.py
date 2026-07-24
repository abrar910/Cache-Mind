"""Metrics Engine — the orchestrator.

Owns the stateful cluster (traffic, cache and GPU signals + counters + rolling series),
steps it once per tick, and assembles a single ``MissionData`` snapshot (the exact JSON
shape the Mission Control UI consumes). Every subsystem's telemetry flows through here,
so this is the one seam to repoint at real Prometheus/DCGM later.
"""
from __future__ import annotations

import random
import time
from collections import deque

from app.config import settings
from app.services import alert_engine, insight_engine, router
from app.services.gpu_cluster import GpuCluster
from app.services.synthetic_engine import Signal

_QUERIES = [
    "How do I reset my password?", "Summarize this contract", "What is a transformer model?",
    "Translate to French", "Explain quantum entanglement", "Write a SQL join",
]
_TIERS = ("Economy", "Standard", "Premium")


class MetricsEngine:
    def __init__(self) -> None:
        self._t0 = time.time()
        self._tick = 0
        self.cluster = GpuCluster()

        # cluster-level signals
        self.rps = Signal(1180, season_amp=280, season_period=90, noise=120, lo=640, hi=1740,
                          seed=3, spike_prob=0.015, spike_mag=180)
        self.cache_hit = Signal(86.4, season_amp=2.4, season_period=120, noise=1.1, lo=80, hi=93, seed=7)
        self.sem_hit = Signal(33, season_amp=2, season_period=130, noise=0.9, lo=26, hi=40, seed=9)
        self.lat_noise = Signal(0, season_amp=4, season_period=45, noise=4, lo=-10, hi=14, seed=5)

        # counters
        self.requests_total = 1_284_000
        self.exact_hits = 540_000
        self.semantic_hits = 421_000
        self.misses = 323_000
        self.saved_total = 48_210.0
        self.saved_today = 3_940.0
        self.index_size = 184_200
        self._feed_id = 1
        self._rng = random.Random(42)

        # rolling series (60 pts) and derived buffers
        self.s_rps: deque = deque(maxlen=60)
        self.s_cache: deque = deque(maxlen=60)
        self.s_sem: deque = deque(maxlen=60)
        self.s_util: deque = deque(maxlen=60)
        self.s_cost: deque = deque(maxlen=60)
        self.s_lat: deque = deque(maxlen=60)
        self.s_perf: deque = deque(maxlen=60)
        self.s_costcmp: deque = deque(maxlen=48)
        self.s_growth: deque = deque(maxlen=40)
        self.feed: deque = deque(maxlen=40)
        self._gpus: list[dict] = self.cluster.step(0, 0.001)

    # ---- one simulation step ---------------------------------------------------
    def step(self, dt: float) -> None:
        self._tick += 1
        t = time.time() - self._t0

        rps = self.rps.step(t, dt)
        cache_hit = self.cache_hit.step(t, dt)
        sem_hit = min(cache_hit - 1, self.sem_hit.step(t, dt))
        exact_hit = cache_hit - sem_hit
        self._gpus = self.cluster.step(t, dt)

        avg_util = sum(g["utilPct"] for g in self._gpus) / len(self._gpus)

        # request accounting for this tick
        per_tick = max(1, round(rps * dt))
        n_exact = round(per_tick * exact_hit / 100)
        n_sem = round(per_tick * sem_hit / 100)
        n_miss = max(0, per_tick - n_exact - n_sem)
        self.requests_total += per_tick
        self.exact_hits += n_exact
        self.semantic_hits += n_sem
        self.misses += n_miss
        self.index_size += self._rng.randint(20, 90)

        # cost: baseline (all premium, no cache) vs actual (only misses, routed).
        # ×12 keeps the "saved today" figure believable over a demo (not ballooning).
        baseline = per_tick * 0.0031
        actual = n_miss * 0.0016
        saved = max(0.0, baseline - actual) * 12
        self.saved_total += saved
        self.saved_today += saved

        # latency percentiles from load
        ln = self.lat_noise.step(t, dt)
        p50 = round(11 + avg_util * 0.08 + ln * 0.3)
        p95 = round(34 + avg_util * 0.26 + ln)
        p99 = round(70 + avg_util * 0.48 + ln * 1.8)

        # append rolling series
        x = self._tick
        self.s_rps.append({"t": x, "v": round(rps)})
        self.s_cache.append({"t": x, "v": round(cache_hit, 1)})
        self.s_sem.append({"t": x, "v": round(sem_hit, 1)})
        self.s_util.append({"t": x, "v": round(avg_util)})
        self.s_cost.append({"t": x, "v": round(saved, 1)})
        self.s_lat.append({"t": x, "v": p95})
        self.s_perf.append({"t": x, "p50": p50, "p95": p95, "p99": p99})
        self.s_costcmp.append({"t": x, "without": round(rps * 0.0031 * 100, 1), "with": round(actual * 100 + 4, 1)})
        self.s_growth.append({"t": x, "v": self.index_size})

        # request feed — a couple of decisions per tick
        for _ in range(2):
            r = self._rng.random()
            path = "exact" if r < exact_hit / 100 else "semantic" if r < cache_hit / 100 else "gpu"
            is_gpu = path == "gpu"
            tier = self._rng.choice(_TIERS) if is_gpu else "Economy"
            gpu = next((g["id"] for g in self._gpus if g["tier"] == tier), "—") if is_gpu else "—"
            self.feed.appendleft({
                "id": self._feed_id, "path": path, "tier": tier if is_gpu else "—",
                "latencyMs": round(self._rng.uniform(38, 128)) if is_gpu else round(self._rng.uniform(0.4, 14), 1),
                "costUsd": round(self._rng.uniform(0.004, 0.06), 4) if is_gpu else 0,
                "similarity": round(self._rng.uniform(0.85, 0.98), 2) if path == "semantic" else None,
                "gpu": gpu,
                "reason": ("byte-identical match" if path == "exact" else
                           "similarity ≥ 0.85" if path == "semantic" else f"{tier} · cheapest capable tier"),
            })
            self._feed_id += 1

    # ---- snapshot assembly (the MissionData contract) --------------------------
    def snapshot(self) -> dict:
        gpus = self._gpus
        cache_hit = self.s_cache[-1]["v"] if self.s_cache else 86.0
        sem_hit = self.s_sem[-1]["v"] if self.s_sem else 33.0
        exact_hit = round(cache_hit - sem_hit, 1)
        rps = self.s_rps[-1]["v"] if self.s_rps else 1180
        p50 = self.s_perf[-1]["p50"] if self.s_perf else 12
        p95 = self.s_perf[-1]["p95"] if self.s_perf else 44
        p99 = self.s_perf[-1]["p99"] if self.s_perf else 78

        avg_util = round(sum(g["utilPct"] for g in gpus) / len(gpus))
        avg_temp = round(sum(g["tempC"] for g in gpus) / len(gpus))
        avg_mem = round(sum(g["memPct"] for g in gpus) / len(gpus))
        tot_power = round(sum(g["powerW"] for g in gpus))
        healthy = sum(g["status"] not in ("critical", "offline") for g in gpus)
        queue_depth = sum(g["queue"] for g in gpus)

        predictions = sorted(
            ({
                "gpu": g["id"], "risk": 100 - g["healthPct"], "rulHours": max(4, round(720 - (100 - g["healthPct"]) * 8)),
                "confidence": min(97, 72 + (100 - g["healthPct"]) // 3),
                "drivers": (["Rising ECC errors", "Temperature trend ↑", "Power draw variance"] if 100 - g["healthPct"] > 55
                            else ["Elevated memory pressure"] if 100 - g["healthPct"] > 25 else ["Nominal"]),
                "recommendation": ("Drain workloads" if 100 - g["healthPct"] > 55 else
                                   "Rebalance load" if 100 - g["healthPct"] > 25 else "Monitor"),
                "status": ("critical" if 100 - g["healthPct"] > 70 else "warning" if 100 - g["healthPct"] > 30 else "healthy"),
            } for g in gpus),
            key=lambda p: p["risk"], reverse=True,
        )

        alerts = alert_engine.generate(gpus, cache_hit)
        insights = insight_engine.generate(gpus=gpus, predictions=predictions, cache_hit=cache_hit,
                                           sem_hit=sem_hit, avg_util=avg_util, saved_today=self.saved_today,
                                           rps_series=list(self.s_rps))
        difficulty = round(0.34 + (avg_util - 60) / 200, 2)
        dist = router.distribution(difficulty)
        worst = predictions[0]

        return {
            "t": self._tick, "loading": False, "source": "live",
            "kpis": {
                "rps": rps, "cacheHitPct": round(cache_hit, 1), "semanticHitPct": round(sem_hit, 1),
                "exactHitPct": exact_hit, "gpuSavedReqs": self.exact_hits + self.semantic_hits,
                "moneySavedToday": round(self.saved_today), "moneySavedTotal": round(self.saved_total),
                "p50": p50, "p95": p95, "p99": p99, "gpuUtilPct": avg_util, "healthyNodes": healthy,
                "totalNodes": len(gpus), "queueDepth": queue_depth, "gpuMemPct": avg_mem,
                "gpuTempC": avg_temp, "gpuPowerW": tot_power, "activeGpus": sum(g["status"] != "offline" for g in gpus),
            },
            "gpus": gpus, "feed": list(self.feed)[:20], "predictions": predictions,
            "semantic": {
                "indexSize": self.index_size, "threshold": settings.semantic_threshold,
                "searchP95Ms": round(1.1 + (avg_util / 100) * 0.6, 2), "hitPct": round(sem_hit, 1),
                "exactPct": exact_hit, "missesPerMin": round(rps * (1 - cache_hit / 100) * 60),
                "growth": list(self.s_growth),
                "topQueries": [{"q": q, "hits": round(9200 - i * 1100), "sim": round(0.99 - i * 0.02, 2)}
                               for i, q in enumerate(_QUERIES)],
                "simDist": [
                    {"bucket": "0.5–0.6", "count": 40}, {"bucket": "0.6–0.7", "count": 120},
                    {"bucket": "0.7–0.8", "count": 380}, {"bucket": "0.8–0.85", "count": 520},
                    {"bucket": "0.85–0.9", "count": 1180}, {"bucket": "0.9–1.0", "count": 1640},
                ],
            },
            "router": {
                "difficulty": difficulty, "confidence": round(90 + (avg_util - 65) / 6),
                "decision": router.route(difficulty), "dist": dist,
                "savedUsd": round(self.saved_today * 0.62), "throughput": list(self.s_rps),
            },
            "scheduler": {
                "placements": [{"gpu": g["id"], "tier": g["tier"], "util": g["utilPct"], "jobs": g["activeJobs"],
                                "queue": g["queue"], "status": g["status"]} for g in gpus],
                "actions": [
                    {"text": f"Migrated sessions off {worst['gpu']}", "kind": "warning", "ageS": 8},
                    {"text": f"Balanced Standard queue → {next((g['id'] for g in gpus if g['tier'] == 'Standard'), '—')}", "kind": "info", "ageS": 26},
                    {"text": f"Pre-warmed {next((g['id'] for g in gpus if g['tier'] == 'Economy'), '—')}", "kind": "info", "ageS": 44},
                    {"text": f"Affinity kept session on {next((g['id'] for g in gpus if g['tier'] == 'Premium'), '—')}", "kind": "info", "ageS": 61},
                ],
            },
            "k8s": {"pods": _pods(self._tick), "namespaces": [
                {"name": "cachemind", "pods": 9, "cpuPct": round(46 + (avg_util - 60) / 4), "memPct": 58},
                {"name": "gpu-operator", "pods": 6, "cpuPct": 22, "memPct": 34},
                {"name": "monitoring", "pods": 5, "cpuPct": 30, "memPct": 41},
                {"name": "kube-system", "pods": 12, "cpuPct": 18, "memPct": 27},
            ]},
            "network": {"links": _links(avg_util)},
            "perf": {"latency": list(self.s_perf), "throughput": list(self.s_rps), "p50": p50, "p95": p95, "p99": p99},
            "cost": {
                "today": round(self.saved_today), "week": round(self.saved_today * 6.4), "month": round(self.saved_today * 27.5),
                "avoidedToday": round(self.saved_today), "gpuSavings": round(self.saved_today * 0.68),
                "cacheSavings": round(self.saved_today * 0.32), "projectedMonth": round(self.saved_today * 30),
                "roi": round(4.2 + (avg_util - 65) / 100, 1), "series": list(self.s_costcmp),
            },
            "alerts": alerts, "insights": insights,
            "series": {
                "rps": list(self.s_rps), "cacheHit": list(self.s_cache), "cost": list(self.s_cost),
                "gpuUtil": list(self.s_util), "semanticHit": list(self.s_sem), "latency": list(self.s_lat),
            },
        }


def _pods(tick: int) -> list[dict]:
    base = [
        ("cachemind-gateway-7f4c", "cachemind", "node-a", 46, 1180, "3/3", 0),
        ("cachemind-gateway-7f4d", "cachemind", "node-b", 51, 1240, "3/3", 0),
        ("redis-master-0", "cachemind", "node-a", 18, 640, "1/1", 0),
        ("faiss-index-0", "cachemind", "node-b", 33, 2100, "1/1", 0),
        ("router-lgbm-6b21", "cachemind", "node-c", 22, 480, "2/2", 1),
        ("dcgm-exporter-8x2", "gpu-operator", "node-d", 9, 210, "4/4", 0),
        ("prometheus-server-0", "monitoring", "node-c", 28, 1580, "1/1", 0),
        ("forecaster-holt-0", "cachemind", "node-b", 14, 320, "1/1", 0),
    ]
    import math
    return [{"name": n, "namespace": ns, "node": nd, "status": "Running", "restarts": rs,
             "cpuPct": max(4, min(92, cpu + round(math.sin(tick / 10 + cpu) * 6))), "memMb": mem, "replicas": rep}
            for n, ns, nd, cpu, mem, rep, rs in base]


def _links(avg_util: float) -> list[dict]:
    import math
    def link(a, b, base, bw, jitter):
        lat = round(base + abs(math.sin(avg_util / 20)) * jitter, 2)
        loss = round(max(0.0, math.sin(avg_util / 30) * 0.03), 2)
        return {"from": a, "to": b, "latencyMs": lat, "bandwidthMbps": round(bw * (0.9 + abs(math.sin(avg_util / 25)) * 0.15)),
                "packetLossPct": loss, "status": "warning" if loss > 0.04 else "healthy"}
    return [link("Gateway", "Redis", 0.6, 940, 0.9), link("Gateway", "FAISS", 1.1, 720, 1.1),
            link("Gateway", "GPU Pool", 3.4, 6100, 3.6), link("Gateway", "Prometheus", 2.0, 210, 2.1),
            link("DCGM", "Prometheus", 1.5, 180, 1.6)]


engine = MetricsEngine()
