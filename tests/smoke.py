"""Quick end-to-end smoke test of the spine (no external services needed).

Run: .venv/Scripts/python.exe -m tests.smoke
"""
from fastapi.testclient import TestClient

from gateway.main import app


def call(client, prompt, conv=None):
    body = {"messages": [{"role": "user", "content": prompt}]}
    if conv:
        body["conversation_id"] = conv
    r = client.post("/v1/chat/completions", json=body)
    return r


def main():
    client = TestClient(app)

    # health
    assert client.get("/health").json()["status"] == "ok"

    # first call => miss, routed + charged
    r1 = call(client, "hi")
    cm1 = r1.json()["cachemind"]
    print("call1:", r1.headers["x-cachemind"])
    assert cm1["cache"] == "miss"
    assert cm1["tier"] == "nano"  # 'hi' is easy -> nano

    # exact repeat => exact hit, zero cost
    r2 = call(client, "hi")
    cm2 = r2.json()["cachemind"]
    print("call2:", r2.headers["x-cachemind"])
    assert cm2["cache"] == "exact"
    assert cm2["cost_usd"] == 0.0
    assert cm2["saved_usd"] > 0.0

    # a hard query => premium tier
    r3 = call(client, "Please derive and prove the optimal algorithm to refactor this design")
    cm3 = r3.json()["cachemind"]
    print("call3:", r3.headers["x-cachemind"])
    assert cm3["tier"] == "premium"

    # state snapshot shape
    state = client.get("/state").json()
    print("state.summary:", state["summary"])
    assert state["summary"]["requests_total"] == 3
    assert state["summary"]["total_saved_usd"] > 0.0
    assert len(state["pods"]) == 7  # 3 nano + 2 standard + 2 premium

    # demo control: degrade a pod
    d = client.post("/admin/degrade").json()
    print("degraded:", d)
    assert d["degraded"] is not None

    print("\nALL SMOKE CHECKS PASSED")


if __name__ == "__main__":
    main()
