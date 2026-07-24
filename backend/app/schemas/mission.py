"""Typed API schemas (Pydantic) — the public contract, mirroring the frontend's
MissionData TypeScript types. The live snapshot is assembled as a dict for exact key
fidelity (one field is the reserved word ``with``); these models document and validate
the sub-resources served by /api/gpu, /api/alerts, /api/insights, etc.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel

Health = Literal["healthy", "warning", "critical", "draining", "idle", "busy", "offline"]
Severity = Literal["critical", "warning", "info"]
Tier = Literal["Economy", "Standard", "Premium"]


class Gpu(BaseModel):
    id: str
    node: str
    tier: Tier
    model: str
    status: Health
    utilPct: int
    memPct: int
    memTotalGb: int
    tempC: int
    powerW: int
    powerCapW: int
    fanPct: int
    queue: int
    activeJobs: int
    eccErrors: int
    xidCount: int
    healthPct: int
    costPerHr: float
    spark: list[int]


class Kpis(BaseModel):
    rps: int
    cacheHitPct: float
    semanticHitPct: float
    exactHitPct: float
    gpuSavedReqs: int
    moneySavedToday: int
    moneySavedTotal: int
    p50: int
    p95: int
    p99: int
    gpuUtilPct: int
    healthyNodes: int
    totalNodes: int
    queueDepth: int
    gpuMemPct: int
    gpuTempC: int
    gpuPowerW: int
    activeGpus: int


class Alert(BaseModel):
    id: int
    severity: Severity
    title: str
    source: str
    ageS: float
    recommendation: str


class Insight(BaseModel):
    id: int
    kind: str
    text: str
    impact: str
    confidence: int


class Prediction(BaseModel):
    gpu: str
    risk: int
    rulHours: int
    confidence: int
    drivers: list[str]
    recommendation: str
    status: Health


class CacheStatus(BaseModel):
    exactHitPct: float
    semanticHitPct: float
    exactBackend: str
    semanticEnabled: bool
    indexSize: int
    threshold: float
    searchP95Ms: float
    missesPerMin: int


class WSMessage(BaseModel):
    event: Literal["metric_update", "gpu_update", "cache_update", "router_update",
                   "alert_update", "prediction_update", "request_update"]
    data: dict
    ts: float
