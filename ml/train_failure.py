"""Train the pod failure predictor on synthetic DCGM telemetry.

Failures are rare, so we lead with **recall and AUC**, not accuracy. Validated on a
held-out split.

Run inside the Docker/Py3.11 image:
  docker compose run --rm gateway python -m ml.train_failure
"""
from __future__ import annotations

import os

import joblib
import numpy as np
from lightgbm import LGBMClassifier
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
from sklearn.model_selection import train_test_split

from ml.data.gen_telemetry import FEATURE_NAMES, generate

MODEL_PATH = "ml/models/failure.pkl"


def main() -> None:
    rows = generate(n_per_class=4000)
    X = np.array([f for f, _ in rows], dtype=float)
    y = np.array([label for _, label in rows], dtype=int)

    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=7, stratify=y)

    clf = LGBMClassifier(
        n_estimators=300,
        num_leaves=31,
        learning_rate=0.05,
        min_child_samples=40,
        random_state=7,
        verbose=-1,
    )
    clf.fit(X_tr, y_tr)

    proba = clf.predict_proba(X_te)[:, 1]
    pred = (proba >= 0.5).astype(int)

    print("=== Failure predictor — held-out report (lead with recall/AUC) ===")
    print(classification_report(y_te, pred, target_names=["healthy", "pre-failure"], digits=3))
    print(f"ROC-AUC: {roc_auc_score(y_te, proba):.3f}")
    print("confusion matrix (rows=true, cols=pred):")
    print(confusion_matrix(y_te, pred))

    importances = sorted(zip(FEATURE_NAMES, clf.feature_importances_), key=lambda x: -x[1])
    print("\ntop features:", ", ".join(f"{n}={v}" for n, v in importances))

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump({"model": clf, "features": FEATURE_NAMES}, MODEL_PATH)
    print(f"\nsaved -> {MODEL_PATH}")


if __name__ == "__main__":
    main()
