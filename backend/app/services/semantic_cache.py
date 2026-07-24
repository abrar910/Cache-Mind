"""Semantic cache service — MiniLM embeddings + FAISS similarity search.

Self-disables when sentence-transformers / faiss aren't installed (e.g. local Python
3.14) so the backend still boots; enabled inside the Docker/3.11 image. Similarity
threshold is configurable. Surface: ``lookup(prompt) -> response | None`` and ``store``.
"""
from __future__ import annotations

from typing import Optional

from app.config import settings


class SemanticCache:
    def __init__(self) -> None:
        self.enabled = False
        self.error: Optional[str] = None
        self._model = None
        self._index = None
        self._responses: list[str] = []
        self.hits = 0
        self.threshold = settings.semantic_threshold
        if settings.use_semantic:
            self._try_init()

    def _try_init(self) -> None:
        try:
            import faiss  # type: ignore
            from sentence_transformers import SentenceTransformer  # type: ignore

            self._model = SentenceTransformer(settings.embed_model)
            dim = self._model.get_sentence_embedding_dimension()
            self._index = faiss.IndexFlatIP(dim)  # cosine via normalized inner product
            self.enabled = True
        except Exception as exc:  # noqa: BLE001
            self.error = f"{type(exc).__name__}: {exc}"
            self.enabled = False

    def _embed(self, text: str):
        import numpy as np  # type: ignore

        v = self._model.encode([text], normalize_embeddings=True)  # type: ignore
        return np.asarray(v, dtype="float32")

    def lookup(self, prompt: str) -> Optional[str]:
        if not self.enabled or self._index is None or self._index.ntotal == 0:
            return None
        try:
            sim, idx = self._index.search(self._embed(prompt), 1)
            if sim[0][0] >= self.threshold:
                self.hits += 1
                return self._responses[int(idx[0][0])]
        except Exception:
            return None
        return None

    def store(self, prompt: str, response: str) -> None:
        if not self.enabled or self._index is None:
            return
        try:
            self._index.add(self._embed(prompt))
            self._responses.append(response)
        except Exception:
            pass

    @property
    def size(self) -> int:
        return self._index.ntotal if self._index is not None else 0


semantic_cache = SemanticCache()
