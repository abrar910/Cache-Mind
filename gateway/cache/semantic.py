"""Semantic cache — MiniLM embeddings + FAISS inner-product search.

If a new prompt is *semantically* close (cosine >= threshold) to one we've answered
before, we serve the cached answer at zero backend cost — catching paraphrases the
exact cache misses. Degrades gracefully: if the model/faiss can't load, it disables
itself and the gateway keeps running (demo safety).

Grounding: vCache (arXiv:2502.03771) motivates confidence-bounded semantic caching.
"""
from __future__ import annotations

import json
import os
import threading
from typing import Optional

from gateway.cache.base import CacheBackend, CacheHit
from gateway.config import settings
from gateway.state.store import StateStore


class SemanticCache(CacheBackend):
    kind = "semantic"

    def __init__(
        self,
        store: StateStore,
        threshold: float | None = None,
        model_name: str | None = None,
        index_path: str | None = None,
    ) -> None:
        self._store = store
        self.threshold = threshold if threshold is not None else settings.semantic_threshold
        self.model_name = model_name or settings.embed_model
        self.index_path = index_path or settings.faiss_index_path
        self.enabled = False
        self.error: str | None = None
        self._lock = threading.Lock()
        self._responses: list[str] = []
        self._prompts: list[str] = []

        try:
            import faiss  # type: ignore
            import numpy as np  # noqa: F401
            from sentence_transformers import SentenceTransformer  # type: ignore

            self._faiss = faiss
            self._np = np
            self.model = SentenceTransformer(self.model_name)
            self.dim = self.model.get_sentence_embedding_dimension()
            self.index = faiss.IndexFlatIP(self.dim)  # cosine on normalized vectors
            self._load()
            self.enabled = True
        except Exception as e:  # pragma: no cover - environment dependent
            self.error = f"{type(e).__name__}: {e}"

    # -------------------------------------------------------------- embedding
    def _embed(self, text: str):
        vec = self.model.encode([text], normalize_embeddings=True)
        return self._np.asarray(vec, dtype="float32")

    # -------------------------------------------------------------- interface
    def lookup(self, prompt: str) -> Optional[CacheHit]:
        if not self.enabled or self.index.ntotal == 0:
            return None
        q = self._embed(prompt)
        with self._lock:
            sims, idx = self.index.search(q, 1)
        sim = float(sims[0][0])
        i = int(idx[0][0])
        if i >= 0 and sim >= self.threshold:
            return CacheHit(response=self._responses[i], kind=self.kind, similarity=round(sim, 4))
        return None

    def store(self, prompt: str, response: str) -> None:  # type: ignore[override]
        if not self.enabled:
            return
        q = self._embed(prompt)
        with self._lock:
            self.index.add(q)
            self._responses.append(response)
            self._prompts.append(prompt)
            self._persist()

    @property
    def size(self) -> int:
        return len(self._responses)

    # -------------------------------------------------------------- persistence
    def _persist(self) -> None:
        try:
            os.makedirs(os.path.dirname(self.index_path) or ".", exist_ok=True)
            self._faiss.write_index(self.index, self.index_path)
            with open(self.index_path + ".meta.json", "w", encoding="utf-8") as f:
                json.dump({"responses": self._responses, "prompts": self._prompts}, f)
        except Exception:
            pass  # persistence is best-effort; never break a request over it

    def _load(self) -> None:
        meta = self.index_path + ".meta.json"
        if os.path.exists(self.index_path) and os.path.exists(meta):
            try:
                self.index = self._faiss.read_index(self.index_path)
                with open(meta, encoding="utf-8") as f:
                    data = json.load(f)
                self._responses = data.get("responses", [])
                self._prompts = data.get("prompts", [])
            except Exception:
                self.index = self._faiss.IndexFlatIP(self.dim)
