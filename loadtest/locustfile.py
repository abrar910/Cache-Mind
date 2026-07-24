"""Locust load test — the scalability proof.

Mixed workload so the cache and router are all exercised under real concurrency:
  - repeated common queries      -> exact hits
  - paraphrased common queries   -> semantic hits
  - unique queries               -> misses (varied difficulty -> tier routing)
  - multi-turn sessions          -> session affinity (warm-pod routing)

As load rises, hit rate climbs and cost-per-request drops — watch the dashboard.

Run (with the gateway up on :8000):
  locust -f loadtest/locustfile.py --host http://localhost:8000
  # then open http://localhost:8089, or headless:
  locust -f loadtest/locustfile.py --host http://localhost:8000 \
         --headless -u 50 -r 10 -t 60s
"""
from __future__ import annotations

import random
import uuid

from locust import HttpUser, between, task

_COMMON = [
    "what is a gpu", "how does caching work", "what is kubernetes",
    "explain redis", "what is a transformer model",
]
_PARAPHRASE = [
    "explain what a gpu is", "how does a cache actually work",
    "can you explain kubernetes", "give me an overview of redis",
    "explain the transformer model",
]
_HARD = [
    "prove {t} converges and derive the complexity bound",
    "design a fault-tolerant {t} system and prove correctness",
]
_TOPICS = ["python", "docker", "faiss", "kafka", "postgres", "a scheduler", "rust"]


def _chat(client, content, conversation_id=None):
    body = {"messages": [{"role": "user", "content": content}]}
    if conversation_id:
        body["conversation_id"] = conversation_id
    client.post("/v1/chat/completions", json=body, name="chat")


class CacheMindUser(HttpUser):
    wait_time = between(0.1, 0.6)

    @task(5)
    def exact_hit(self):
        _chat(self.client, random.choice(_COMMON))

    @task(3)
    def semantic_hit(self):
        _chat(self.client, random.choice(_PARAPHRASE))

    @task(3)
    def unique_miss(self):
        _chat(self.client, f"what is {random.choice(_TOPICS)} number {random.randint(1, 9999)}")

    @task(2)
    def hard_query(self):
        _chat(self.client, random.choice(_HARD).replace("{t}", random.choice(_TOPICS)))

    @task(2)
    def session(self):
        conv = str(uuid.uuid4())
        for i in range(3):  # multi-turn -> affinity to a warm pod
            _chat(self.client, f"turn {i} in my session about {random.choice(_TOPICS)}", conv)
