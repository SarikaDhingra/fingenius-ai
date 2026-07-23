"""Run with: pytest tests/ -v"""
import sys
import os
from datetime import datetime, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.ml.categorizer import predict_category, train
from app.ml.fraud_detector import score_transactions
from app.ml.forecaster import forecast_daily_spend


def test_categorizer_predicts_food():
    train()
    result = predict_category("Starbucks Coffee 350")
    assert result["category"] == "Food"
    assert result["confidence"] > 0.3


def test_categorizer_predicts_income():
    train()
    result = predict_category("Monthly salary credit")
    assert result["category"] == "Income"


def test_fraud_detector_flags_outlier():
    base = datetime(2026, 1, 1, 12, 0)
    txns = [{"id": f"t{i}", "amount": 500 + i, "date": base + timedelta(days=i), "is_new_merchant": False} for i in range(15)]
    txns.append({"id": "outlier", "amount": 50000, "date": base + timedelta(days=16), "is_new_merchant": True})
    results = score_transactions(txns)
    outlier_result = next(r for r in results if r["id"] == "outlier")
    assert outlier_result["is_anomaly"] is True


def test_forecaster_returns_forecast():
    base = datetime(2026, 1, 1)
    history = [{"date": base + timedelta(days=i), "amount": 500 + i * 2} for i in range(30)]
    result = forecast_daily_spend(history, horizon_days=14)
    assert len(result["forecast"]) == 14
    assert result["next_month_total"] > 0
