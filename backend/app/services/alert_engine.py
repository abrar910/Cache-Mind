"""Alert engine — turns subsystem state into Info / Warning / Critical alerts.

Alerts are derived from live GPU health, memory pressure and cache trends. Each alert
carries a severity, source, age and a recommended action.
"""
from __future__ import annotations


def generate(gpus: list[dict], cache_hit: float) -> list[dict]:
    alerts: list[dict] = []

    def add(severity: str, title: str, source: str, age: float, rec: str) -> None:
        alerts.append({
            "id": len(alerts) + 1, "severity": severity, "title": title,
            "source": source, "ageS": age, "recommendation": rec,
        })

    for g in gpus:
        risk = 100 - g["healthPct"]
        if g["status"] == "critical":
            add("critical", f"{g['id']} failure risk {risk}%", "Predictive ML", 0,
                f"Drain workloads off {g['id']} — rising ECC + temperature")
        elif g["status"] == "draining":
            add("warning", f"{g['id']} draining · risk {risk}%", "Scheduler", 12,
                f"Migrating sessions to a healthy {g['tier']} pod")
        elif g["tempC"] > 82:
            add("warning", f"{g['id']} temperature {g['tempC']}°C", "DCGM", 30,
                f"Throttle {g['tier']} workload or raise fan curve")
        elif g["memPct"] > 88:
            add("warning", f"{g['id']} memory pressure {g['memPct']}%", "DCGM", 40,
                f"Rebalance {g['tier']} load")

    if cache_hit < 83:
        add("info", f"Cache hit ratio dropped to {round(cache_hit, 1)}%", "CacheMind Engine", 8,
            "Consider lowering similarity threshold to 0.84 off-peak")

    add("info", "Autoscaler pre-warmed 2 pods", "Scheduler", 120,
        "No action — predicted spike absorbed")
    return alerts[:14]
