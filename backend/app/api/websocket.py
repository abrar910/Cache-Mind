"""WebSocket stream — pushes telemetry every 2s (no polling, no refresh).

On each broadcast cycle the server emits typed events derived from one snapshot:
``metric_update`` (full MissionData) plus focused ``gpu_update`` / ``cache_update`` /
``router_update`` / ``alert_update`` / ``prediction_update`` / ``request_update``.
A client can subscribe to just what it needs.
"""
from __future__ import annotations

import asyncio
import time

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.config import settings
from app.services.metrics_engine import engine

router = APIRouter()


def _events(snapshot: dict) -> list[dict]:
    ts = time.time()
    return [
        {"event": "metric_update", "ts": ts, "data": snapshot},
        {"event": "gpu_update", "ts": ts, "data": {"gpus": snapshot["gpus"]}},
        {"event": "cache_update", "ts": ts, "data": {
            "cacheHitPct": snapshot["kpis"]["cacheHitPct"], "semanticHitPct": snapshot["kpis"]["semanticHitPct"],
            "indexSize": snapshot["semantic"]["indexSize"]}},
        {"event": "router_update", "ts": ts, "data": snapshot["router"]},
        {"event": "alert_update", "ts": ts, "data": {"alerts": snapshot["alerts"]}},
        {"event": "prediction_update", "ts": ts, "data": {"predictions": snapshot["predictions"]}},
        {"event": "request_update", "ts": ts, "data": {"feed": snapshot["feed"]}},
    ]


@router.websocket("/ws")
async def ws(websocket: WebSocket) -> None:
    await websocket.accept()
    try:
        while True:
            snapshot = engine.snapshot()
            for msg in _events(snapshot):
                await websocket.send_json(msg)
            await asyncio.sleep(settings.broadcast_interval_s)
    except WebSocketDisconnect:
        return
    except Exception:
        await websocket.close()
