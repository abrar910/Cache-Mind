"""Synthetic labeled queries for the difficulty classifier.

Difficulty is somewhat definitional, so to keep the model non-trivial we:
  - draw from templated vocabularies that *overlap* between classes,
  - vary length and phrasing,
  - inject label noise (~8%) and borderline items,
so the classifier must learn a real boundary rather than memorize a keyword rule.

Labels: 0 = easy (-> nano), 1 = medium (-> standard), 2 = hard (-> premium).
"""
from __future__ import annotations

import random

LABELS = {0: "easy", 1: "medium", 2: "hard"}

_EASY = [
    "hi", "hello there", "thanks!", "good morning", "what is a {t}", "define {t}",
    "who invented the {t}", "when was {t} created", "is {t} free", "capital of {t}",
    "how are you", "what time is it in {t}", "spell {t}", "translate {t} to spanish",
    "{t} meaning", "what color is a {t}",
]
_MEDIUM = [
    "how do I set up {t} on my laptop",
    "explain how {t} works in simple terms",
    "what is the difference between {t} and {t2}",
    "give me a summary of {t}",
    "what are the pros and cons of {t}",
    "how do I fix a {t} error in my project",
    "recommend a good {t} for beginners",
    "walk me through installing {t}",
    "what should I know before learning {t}",
    "how much does {t} usually cost per month",
]
_HARD = [
    "prove that {t} converges under the given constraints and derive the bound",
    "design a fault-tolerant {t} architecture that scales to millions of users",
    "debug this code and explain the root cause: def f(x): return x/{n} if x else g({n})",
    "optimize the {t} algorithm for cache locality and analyze its complexity",
    "compare and evaluate three {t} strategies with trade-offs, step by step",
    "derive the gradient of the {t} loss and justify each step",
    "refactor this class hierarchy for {t} and reason about the design trade-offs",
    "analyze why this distributed {t} deadlocks and propose a provably correct fix",
    "architect an end-to-end {t} pipeline and prove its correctness under failures",
    "given the matrix equation, solve for the {t} and show the full derivation",
    # short but reasoning-dense — teaches the model that keyword density, not just
    # length, signals hardness (so "prove X and derive the bound" -> hard).
    "prove {t} converges and derive the bound",
    "derive the {t} complexity and prove it is optimal",
    "optimize {t} and analyze the trade-offs",
    "prove that {t} is correct and justify each step",
    "why does {t} deadlock, prove a fix",
    "refactor {t} and reason about the design trade-offs",
]

_TOPICS = [
    "python", "gpu", "kubernetes", "redis", "france", "a transformer", "docker",
    "postgres", "an api", "the cache", "a scheduler", "the router", "faiss", "linux",
    "react", "the model", "a database", "the network", "a graph", "tensor",
]


def _fill(template: str, rng: random.Random) -> str:
    return (
        template.replace("{t2}", rng.choice(_TOPICS))
        .replace("{t}", rng.choice(_TOPICS))
        .replace("{n}", str(rng.randint(2, 99)))
    )


def generate(n_per_class: int = 500, noise: float = 0.08, seed: int = 42):
    rng = random.Random(seed)
    rows: list[tuple[str, int]] = []
    for label, templates in [(0, _EASY), (1, _MEDIUM), (2, _HARD)]:
        for _ in range(n_per_class):
            text = _fill(rng.choice(templates), rng)
            y = label
            if rng.random() < noise:  # flip to an adjacent class => realistic overlap
                y = max(0, min(2, label + rng.choice([-1, 1])))
            rows.append((text, y))
    rng.shuffle(rows)
    return rows


if __name__ == "__main__":
    for text, y in generate(3):
        print(f"{LABELS[y]:7} | {text}")
