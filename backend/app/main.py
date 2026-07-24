"""CacheMind Mission Control backend — FastAPI application.

Wires the service layer to HTTP/WebSocket/Prometheus and runs the background loop that
steps the stateful synthetic engine, records the replay timeline, updates Prometheus
gauges and (optionally) persists to PostgreSQL. Boots fully on the spine (no Redis /
FAISS / PostgreSQL required) and lights those up when present.
"""
from __future__ import annotations

import asyncio
import contextlib
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware

from app.api import gateway, rest, websocket
from app.config import settings
from app.db import postgres
from app.monitoring import prometheus_exporter
from app.services.exact_cache import exact_cache
from app.services.metrics_engine import engine
from app.services.replay_engine import replay_engine
from app.services.semantic_cache import semantic_cache


async def _engine_loop() -> None:
    """Step the engine every tick; record + export + persist on the broadcast cadence."""
    last = time.time()
    since_persist = 0.0
    while True:
        now = time.time()
        dt = min(2.0, now - last)
        last = now
        try:
            engine.step(dt)
            snapshot = engine.snapshot()
            prometheus_exporter.update(snapshot)
            replay_engine.record(snapshot)
            since_persist += dt
            if since_persist >= settings.broadcast_interval_s:
                since_persist = 0.0
                postgres.persist_snapshot(snapshot)
        except Exception:
            pass
        await asyncio.sleep(settings.tick_interval_s)


@asynccontextmanager
async def lifespan(app: FastAPI):
    postgres.init()
    task = asyncio.create_task(_engine_loop())
    yield
    task.cancel()
    with contextlib.suppress(asyncio.CancelledError):
        await task


app = FastAPI(
    title="CacheMind Mission Control API",
    version="1.0.0",
    description="Modular telemetry backend powering the Mission Control Live UI.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(rest.router)
app.include_router(gateway.router)
app.include_router(websocket.router)


@app.get("/metrics", summary="Prometheus scrape endpoint")
def metrics() -> Response:
    return Response(prometheus_exporter.render(), media_type="text/plain; version=0.0.4")


@app.get("/health", summary="Liveness + subsystem status")
def health() -> dict:
    return {
        "status": "ok",
        "tick": engine._tick,  # noqa: SLF001 — intentional read of the loop counter
        "gpus": len(engine.cluster.gpus),
        "exact_cache": exact_cache.backend,
        "semantic_cache": {"enabled": semantic_cache.enabled, "size": semantic_cache.size, "error": semantic_cache.error},
        "postgres": postgres.available(),
        "replay_frames": replay_engine.frames,
    }
