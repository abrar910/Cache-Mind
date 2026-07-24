"""CacheMind gateway — the async FastAPI app that runs the control loop.

Per request the pipeline is: exact cache -> semantic cache -> router (tier + pod)
-> mock GPU backend, recording every decision to the shared state store and
Prometheus. The response carries an `x-cachemind` header showing what happened.
"""
from __future__ import annotations

import asyncio
import time
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest
from pydantic import BaseModel

from gateway import metrics
from gateway.backend.mock_pool import MockPool
from gateway.cache.exact import ExactCache
from gateway.cache.semantic import SemanticCache
from gateway.config import settings
from gateway.predictive.failure import FailurePredictor
from gateway.predictive.forecaster import DemandForecaster
from gateway.router import ROUTER_MODE, classify_difficulty, difficulty_to_tier, select_pod
from gateway.state.store import store

# --- pipeline components (share the single global store) ---
pool = MockPool(store)
exact_cache = ExactCache(store)
# Self-disables if faiss/sentence-transformers aren't installed (e.g. local Py3.14),
# so the gateway still runs; enabled inside the Docker/Py3.11 image.
semantic_cache = SemanticCache(store)

# --- predictive workers: independent, read/write the shared store ---
failure_predictor = FailurePredictor(store)
forecaster = DemandForecaster(store)


async def _predictive_loop():
    """Every tick: refresh pod failure risk and the demand forecast, then sync gauges.
    This is the coherent loop — the router reads whatever these workers write."""
    while True:
        try:
            failure_predictor.step()
            forecaster.step()
            _sync_metrics_gauges()
        except Exception:
            pass
        await asyncio.sleep(1.5)


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(_predictive_loop())
    yield
    task.cancel()


app = FastAPI(title="CacheMind Gateway", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.dashboard_origin, "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- OpenAI-compatible request shape (looks like a real inference endpoint) ---
class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    model: Optional[str] = None
    messages: list[Message]
    conversation_id: Optional[str] = None


def _mock_response(prompt: str, tier: str) -> str:
    return f"[{tier}] response to: {prompt[:80]}"


def _sync_metrics_gauges() -> None:
    for pod in store.pods.values():
        metrics.queue_depth.labels(pod=pod["id"]).set(pod["queue_depth"])
        metrics.pod_failure_risk.labels(pod=pod["id"]).set(pod["failure_risk"])


@app.post("/v1/chat/completions")
async def chat_completions(req: ChatRequest, response: Response):
    prompt = next((m.content for m in reversed(req.messages) if m.role == "user"), "")
    conversation_id = req.conversation_id or ""
    t0 = time.time()

    baseline_cost, baseline_latency_ms = pool.baseline_cost_and_latency(prompt)

    # 1) exact cache -----------------------------------------------------------
    hit = exact_cache.lookup(prompt)
    outcome, tier, pod_id, text, actual_cost = "miss", None, None, "", 0.0

    if hit:
        outcome, text, actual_cost = "exact", hit.response, 0.0
        metrics.cache_hits_total.labels(type="exact").inc()

    # 2) semantic cache (embedding runs off the event loop) -------------------
    elif semantic_cache.enabled and (shit := await asyncio.to_thread(semantic_cache.lookup, prompt)):
        outcome, text, actual_cost = "semantic", shit.response, 0.0
        metrics.cache_hits_total.labels(type="semantic").inc()

    # 3 & 4) router + mock backend --------------------------------------------
    else:
        difficulty = classify_difficulty(prompt)
        tier = difficulty_to_tier(difficulty)
        pod = select_pod(store, pool.pods_for_tier(tier), conversation_id)
        pod_id = pod["id"]
        result = await pool.infer(pod_id, prompt)
        actual_cost = result.cost_usd
        text = _mock_response(prompt, tier)

        # write back: exact + semantic cache + session affinity
        exact_cache.store(prompt, text)
        if semantic_cache.enabled:
            await asyncio.to_thread(semantic_cache.store, prompt, text)
        if conversation_id:
            store.set_warm_pod(conversation_id, pod_id)
            pod["warm_sessions"] = len({conversation_id})  # simple demo signal

    actual_latency_ms = round((time.time() - t0) * 1000, 1)
    saved = store.record_request(
        outcome=outcome,
        tier=tier,
        actual_cost=actual_cost,
        baseline_cost=baseline_cost,
        actual_latency_ms=actual_latency_ms,
        baseline_latency_ms=baseline_latency_ms,
        pod_id=pod_id,
    )

    # metrics
    metrics.requests_total.labels(cache=outcome, tier=tier or "none").inc()
    metrics.cost_usd_total.inc(actual_cost)
    metrics.cost_saved_usd_total.inc(saved)
    metrics.latency_seconds.observe(actual_latency_ms / 1000.0)
    _sync_metrics_gauges()

    # x-cachemind header: what the control loop decided
    response.headers["x-cachemind"] = (
        f"cache={outcome};tier={tier or '-'};pod={pod_id or '-'};"
        f"cost_usd={actual_cost:.6f};saved_usd={saved:.6f}"
    )

    return {
        "id": f"chatcmpl-{int(time.time()*1000)}",
        "object": "chat.completion",
        "model": req.model or (tier or "cachemind"),
        "choices": [{"index": 0, "message": {"role": "assistant", "content": text}, "finish_reason": "stop"}],
        "cachemind": {"cache": outcome, "tier": tier, "pod": pod_id,
                      "cost_usd": actual_cost, "saved_usd": saved,
                      "latency_ms": actual_latency_ms},
    }


@app.get("/state")
async def get_state():
    return store.snapshot()


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "pods": len(store.pods),
        "requests": store.requests_total,
        "router_mode": ROUTER_MODE,
        "failure_predictor": failure_predictor.enabled,
        "semantic_cache": {
            "enabled": semantic_cache.enabled,
            "size": semantic_cache.size,
            "error": semantic_cache.error,
        },
    }


@app.get("/metrics")
async def prometheus_metrics():
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)


# --- demo controls (for the live 'pod goes red' moment) ---
@app.post("/admin/degrade")
async def admin_degrade():
    pod_id = pool.degrade_random_pod()
    return {"degraded": pod_id}


@app.post("/admin/heal")
async def admin_heal():
    pool.heal_all()
    return {"status": "healed"}
