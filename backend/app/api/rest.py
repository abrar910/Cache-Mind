"""REST read endpoints — the Metrics API.

Every endpoint reads the current engine snapshot (or a slice of it). The full
MissionData contract lives at /api/live; the rest are focused sub-resources.
"""
from __future__ import annotations

from fastapi import APIRouter

from app.services.exact_cache import exact_cache
from app.services.metrics_engine import engine
from app.services.replay_engine import replay_engine
from app.services.semantic_cache import semantic_cache

router = APIRouter(prefix="/api", tags=["metrics"])


@router.get("/live", summary="Full MissionData snapshot (UI contract)")
def live() -> dict:
    return engine.snapshot()


@router.get("/metrics", summary="KPIs + rolling series")
def metrics() -> dict:
    s = engine.snapshot()
    return {"kpis": s["kpis"], "series": s["series"], "perf": s["perf"]}


@router.get("/gpu", summary="GPU fleet + cluster summary")
def gpu() -> dict:
    s = engine.snapshot()
    gpus = s["gpus"]
    return {
        "gpus": gpus,
        "summary": {
            "total": len(gpus), "online": s["kpis"]["activeGpus"], "healthy": s["kpis"]["healthyNodes"],
            "avgUtil": s["kpis"]["gpuUtilPct"], "avgTemp": s["kpis"]["gpuTempC"],
            "totalPowerW": s["kpis"]["gpuPowerW"], "queueDepth": s["kpis"]["queueDepth"],
        },
    }


@router.get("/cache", summary="Exact + semantic cache status")
def cache() -> dict:
    s = engine.snapshot()
    return {
        "exactHitPct": s["kpis"]["exactHitPct"], "semanticHitPct": s["kpis"]["semanticHitPct"],
        "exactBackend": exact_cache.backend, "semanticEnabled": semantic_cache.enabled,
        "semanticError": semantic_cache.error, "indexSize": s["semantic"]["indexSize"],
        "threshold": s["semantic"]["threshold"], "searchP95Ms": s["semantic"]["searchP95Ms"],
        "missesPerMin": s["semantic"]["missesPerMin"], "topQueries": s["semantic"]["topQueries"],
        "simDist": s["semantic"]["simDist"],
    }


@router.get("/router", summary="Cost-aware router state")
def router_state() -> dict:
    return engine.snapshot()["router"]


@router.get("/alerts", summary="Live alert stream")
def alerts() -> dict:
    return {"alerts": engine.snapshot()["alerts"]}


@router.get("/insights", summary="AI insight recommendations")
def insights() -> dict:
    return {"insights": engine.snapshot()["insights"]}


@router.get("/replay/frames", summary="Replay timeline length")
def replay_frames() -> dict:
    return {"frames": replay_engine.frames}


@router.get("/replay/timeline", summary="Lightweight replay scrub track")
def replay_timeline() -> dict:
    return {"timeline": replay_engine.timeline()}


@router.get("/replay/frame/{index}", summary="One recorded MissionData frame")
def replay_frame(index: int) -> dict:
    return replay_engine.frame(index) or {}
