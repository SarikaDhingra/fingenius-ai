"""
AI Expense Categorizer.

Trains a lightweight text-classification pipeline (character n-gram TF-IDF +
Multinomial Naive Bayes) on merchant/description strings so it copes well
with short, noisy inputs like "Starbucks #4471" or "SWIGGY*ORDER99182".

The model trains in well under a second on the seed set and is cached at
module level. When a user's own labelled transactions accumulate, they are
blended into retraining so the model gets more personalized over time.
"""
from __future__ import annotations

import re
import threading
from typing import List, Tuple

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import ComplementNB
from sklearn.pipeline import Pipeline

from app.ml.training_data import SEED_EXAMPLES

_lock = threading.Lock()
_pipeline: Pipeline | None = None
_min_confidence = 0.35


def _clean(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[^a-z0-9\s&]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _build_pipeline() -> Pipeline:
    return Pipeline([
        ("tfidf", TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 4), min_df=1, sublinear_tf=True)),
        ("clf", ComplementNB(alpha=0.3)),
    ])


def train(extra_examples: List[Tuple[str, str]] | None = None) -> Pipeline:
    """Train (or retrain) the categorizer. extra_examples lets us blend in a
    user's own manually-categorized transactions for personalization."""
    global _pipeline
    examples = list(SEED_EXAMPLES) + list(extra_examples or [])
    texts = [_clean(t) for t, _ in examples]
    labels = [c for _, c in examples]

    pipeline = _build_pipeline()
    pipeline.fit(texts, labels)

    with _lock:
        _pipeline = pipeline
    return pipeline


def _get_pipeline() -> Pipeline:
    if _pipeline is None:
        return train()
    return _pipeline


def predict_category(text: str) -> dict:
    """Predict a category for a merchant/description string.

    Returns {"category": str, "confidence": float, "is_confident": bool}
    """
    if not text or not text.strip():
        return {"category": "Other", "confidence": 0.0, "is_confident": False}

    pipeline = _get_pipeline()
    cleaned = _clean(text)
    proba = pipeline.predict_proba([cleaned])[0]
    classes = pipeline.classes_
    best_idx = proba.argmax()
    category = str(classes[best_idx])
    confidence = float(proba[best_idx])

    return {
        "category": category,
        "confidence": round(confidence, 4),
        "is_confident": confidence >= _min_confidence,
    }


def top_predictions(text: str, k: int = 3) -> List[dict]:
    pipeline = _get_pipeline()
    cleaned = _clean(text)
    proba = pipeline.predict_proba([cleaned])[0]
    classes = pipeline.classes_
    ranked = sorted(zip(classes, proba), key=lambda x: x[1], reverse=True)[:k]
    return [{"category": str(c), "confidence": round(float(p), 4)} for c, p in ranked]
