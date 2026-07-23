"""
Fraud / anomaly detector.

Uses an Isolation Forest over a small per-transaction feature vector, scored
against a user's own transaction history so "unusual" is always relative to
that person's normal behavior, not a global threshold. Falls back to a
simple statistical rule (z-score on amount) when there isn't enough history
yet to fit a model (cold start, e.g. first week of use).
"""
from __future__ import annotations

from datetime import datetime
from typing import List, Dict, Any

import numpy as np
from sklearn.ensemble import IsolationForest

MIN_TXNS_FOR_MODEL = 12


def _hour_of_day(dt: datetime) -> int:
    return dt.hour if dt else 12


def _features(txns: List[Dict[str, Any]]) -> np.ndarray:
    amounts = np.array([t["amount"] for t in txns], dtype=float)
    mean_amt = amounts.mean() if len(amounts) else 0.0
    std_amt = amounts.std() if len(amounts) else 1.0
    std_amt = std_amt if std_amt > 1e-6 else 1.0

    rows = []
    for t in txns:
        amt_z = (t["amount"] - mean_amt) / std_amt
        hour = _hour_of_day(t.get("date"))
        is_new_merchant = 1.0 if t.get("is_new_merchant") else 0.0
        rows.append([t["amount"], amt_z, hour, is_new_merchant])
    return np.array(rows, dtype=float)


def score_transactions(txns: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    txns: list of dicts with keys: id, amount, date (datetime), is_new_merchant (bool)
    Returns list of {id, anomaly_score (0-1, higher = more unusual), is_anomaly, reason}
    """
    if not txns:
        return []

    amounts = np.array([t["amount"] for t in txns], dtype=float)
    mean_amt = amounts.mean()
    std_amt = amounts.std() if amounts.std() > 1e-6 else 1.0

    results = []

    if len(txns) >= MIN_TXNS_FOR_MODEL:
        X = _features(txns)
        model = IsolationForest(
            n_estimators=150, contamination=0.08, random_state=42
        )
        model.fit(X)
        raw_scores = model.decision_function(X)  # higher = more normal
        preds = model.predict(X)  # -1 anomaly, 1 normal

        # Normalize raw_scores into a 0-1 "unusualness" score
        lo, hi = raw_scores.min(), raw_scores.max()
        span = (hi - lo) if (hi - lo) > 1e-6 else 1.0

        for t, raw, pred in zip(txns, raw_scores, preds):
            unusualness = float(1 - (raw - lo) / span)
            is_anomaly = pred == -1
            reason = _explain(t, mean_amt, std_amt, is_anomaly)
            results.append({
                "id": t["id"],
                "anomaly_score": round(unusualness, 4),
                "is_anomaly": bool(is_anomaly),
                "reason": reason,
            })
    else:
        # Cold start fallback: simple z-score rule
        for t in txns:
            z = (t["amount"] - mean_amt) / std_amt
            is_anomaly = abs(z) > 2.5 or (t.get("is_new_merchant") and t["amount"] > mean_amt * 3)
            reason = _explain(t, mean_amt, std_amt, is_anomaly)
            results.append({
                "id": t["id"],
                "anomaly_score": round(min(abs(z) / 4, 1.0), 4),
                "is_anomaly": bool(is_anomaly),
                "reason": reason,
            })

    return results


def _explain(t: Dict[str, Any], mean_amt: float, std_amt: float, is_anomaly: bool) -> str:
    if not is_anomaly:
        return "Consistent with your usual spending pattern."
    if t["amount"] > mean_amt + 2 * std_amt:
        return f"Amount is unusually high compared to your average transaction (~{mean_amt:.0f})."
    if t.get("is_new_merchant"):
        return "First time transacting with this merchant, combined with an atypical amount."
    hour = _hour_of_day(t.get("date"))
    if hour < 5 or hour > 23:
        return "Transaction occurred at an unusual hour."
    return "Transaction pattern deviates from your typical behavior."
