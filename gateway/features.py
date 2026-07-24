"""Query-difficulty features — the single source of truth shared by training and
inference. Both `ml/train_router.py` and the live router extract features here, so
the model never sees a different feature distribution at serve time than at train time.

Pure-Python (no numpy) so the gateway stays light; training wraps these in an array.
"""
from __future__ import annotations

import re

_CODE = re.compile(r"(\bdef\b|\bclass\b|\bimport\b|\bfunction\b|=>|::|[{}();]|</?\w+>)")
_MATH = re.compile(r"(\d+\s*[+\-*/^%]\s*\d+|\b(integral|derivative|matrix|equation|theorem|probability)\b)", re.I)
_REASONING = re.compile(
    r"\b(prove|derive|explain why|analy[sz]e|design|optimi[sz]e|compare|evaluate|"
    r"refactor|debug|algorithm|architect|trade[- ]?off|justify|reason|step[- ]by[- ]step)\b",
    re.I,
)
_GREETING = re.compile(r"^\s*(hi|hey|hello|thanks|thank you|yo|sup|good (morning|evening))\b", re.I)

FEATURE_NAMES = [
    "token_count",
    "char_count",
    "avg_word_len",
    "num_question_marks",
    "code_char_count",
    "has_code",
    "has_math",
    "reasoning_kw_count",
    "has_reasoning",
    "num_sentences",
    "is_greeting",
]


def extract_features(prompt: str) -> list[float]:
    words = prompt.split()
    token_count = len(words)
    char_count = len(prompt)
    avg_word_len = (sum(len(w) for w in words) / token_count) if token_count else 0.0
    reasoning_hits = _REASONING.findall(prompt)
    num_sentences = max(1, len(re.findall(r"[.!?]+", prompt)))
    code_chars = len(re.findall(r"[{}();=]", prompt))

    return [
        float(token_count),
        float(char_count),
        round(avg_word_len, 3),
        float(prompt.count("?")),
        float(code_chars),
        1.0 if _CODE.search(prompt) else 0.0,
        1.0 if _MATH.search(prompt) else 0.0,
        float(len(reasoning_hits)),
        1.0 if reasoning_hits else 0.0,
        float(num_sentences),
        1.0 if _GREETING.search(prompt) else 0.0,
    ]
