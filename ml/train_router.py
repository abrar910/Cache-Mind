"""Train the query-difficulty classifier (RouteLLM-style tiering).

  easy -> nano, medium -> standard, hard -> premium.

Run inside the Docker/Py3.11 image (needs lightgbm/sklearn):
  docker compose run --rm gateway python -m ml.train_router
"""
from __future__ import annotations

import os

import joblib
import numpy as np
from lightgbm import LGBMClassifier
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split

from gateway.features import FEATURE_NAMES, extract_features
from ml.data.gen_queries import LABELS, generate

MODEL_PATH = "ml/models/router.pkl"


def main() -> None:
    rows = generate(n_per_class=600)
    X = np.array([extract_features(t) for t, _ in rows], dtype=float)
    y = np.array([label for _, label in rows], dtype=int)

    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=7, stratify=y)

    clf = LGBMClassifier(
        n_estimators=200,
        num_leaves=31,
        learning_rate=0.05,
        min_child_samples=20,
        random_state=7,
        verbose=-1,
    )
    clf.fit(X_tr, y_tr)

    pred = clf.predict(X_te)
    print("=== Router difficulty classifier — held-out report ===")
    print(classification_report(y_te, pred, target_names=[LABELS[i] for i in range(3)], digits=3))
    print("confusion matrix (rows=true, cols=pred):")
    print(confusion_matrix(y_te, pred))

    importances = sorted(zip(FEATURE_NAMES, clf.feature_importances_), key=lambda x: -x[1])
    print("\ntop features:", ", ".join(f"{n}={v}" for n, v in importances[:5]))

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump({"model": clf, "features": FEATURE_NAMES}, MODEL_PATH)
    print(f"\nsaved -> {MODEL_PATH}")


if __name__ == "__main__":
    main()
