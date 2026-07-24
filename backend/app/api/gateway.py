"""Gateway Service — the real request path.

Receives inference requests, runs the coherent pipeline (exact cache → semantic cache
→ cost-aware router → tier), measures latency, logs the decision. OpenAI-compatible
shape so it looks like a real inference endpoint. This is the write path that would,
in production, actually serve traffic; the dashboard telemetry is driven by the engine.
"""
from __future__ import annotations

import time
from typing import Optional

from fastapi import APIRouter
from pydantic import BaseModel

from app.services import router as cost_router
from app.services.exact_cache import exact_cache
from app.services.semantic_cache import semantic_cache

router = APIRouter(tags=["gateway"])


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    model: Optional[str] = None
    messages: list[Message]
    conversation_id: Optional[str] = None


@router.post("/v1/chat/completions", summary="OpenAI-compatible inference gateway")
def chat_completions(req: ChatRequest) -> dict:
    prompt = next((m.content for m in reversed(req.messages) if m.role == "user"), "")
    t0 = time.time()

    outcome, tier, text = "miss", None, ""
    if (hit := exact_cache.lookup(prompt)) is not None:
        outcome, text = "exact", hit
    elif (shit := semantic_cache.lookup(prompt)) is not None:
        outcome, text = "semantic", shit
    else:
        difficulty = cost_router.classify_difficulty(prompt)
        tier = cost_router.route(difficulty)
        text = f"[{tier}] response to: {prompt[:80]}"
        exact_cache.store(prompt, text)
        semantic_cache.store(prompt, text)

    latency_ms = round((time.time() - t0) * 1000, 2)
    return {
        "id": f"chatcmpl-{int(time.time() * 1000)}",
        "object": "chat.completion",
        "model": req.model or (tier or "cachemind"),
        "choices": [{"index": 0, "message": {"role": "assistant", "content": text}, "finish_reason": "stop"}],
        "cachemind": {"cache": outcome, "tier": tier, "latency_ms": latency_ms},
    }
