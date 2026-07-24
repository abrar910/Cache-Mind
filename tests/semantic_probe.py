"""Probe real MiniLM cosine similarities to pick a sensible semantic-cache threshold.

Run inside the Docker/Py3.11 image:
  docker compose run --rm gateway python -m tests.semantic_probe
"""
from sentence_transformers import SentenceTransformer
from sentence_transformers.util import cos_sim

PAIRS = [
    ("what is a GPU", "what is a GPU?"),                       # near-exact
    ("what is a GPU", "explain what a GPU is"),                # paraphrase
    ("what is a GPU", "can you tell me about GPUs"),           # paraphrase
    ("how do I reset my password", "steps to reset password"),# paraphrase
    ("what is a GPU", "what is the capital of France"),        # unrelated (should be low)
    ("summarize this article", "give me a summary of the article"),
]


def main():
    model = SentenceTransformer("all-MiniLM-L6-v2")
    print(f"{'sim':>6}  a  |  b")
    for a, b in PAIRS:
        va = model.encode(a, normalize_embeddings=True)
        vb = model.encode(b, normalize_embeddings=True)
        sim = float(cos_sim(va, vb))
        print(f"{sim:6.3f}  {a!r}  |  {b!r}")


if __name__ == "__main__":
    main()
