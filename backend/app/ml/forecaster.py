"""
Spending prediction (time-series forecasting).

Tries Prophet first (best quality, handles seasonality well) and transparently
falls back to a lightweight trend + weekday-seasonality model built on plain
numpy/pandas if Prophet isn't installed or fails to fit (e.g. too little
history). This means the forecasting endpoint never hard-fails just because
a heavy optional dependency wasn't installed.
"""
from __future__ import annotations

from datetime import timedelta
from typing import List, Dict, Any

import numpy as np
import pandas as pd

try:
    from prophet import Prophet
    _HAS_PROPHET = True
except Exception:  # pragma: no cover - prophet is optional/heavy
    _HAS_PROPHET = False


def forecast_daily_spend(
    history: List[Dict[str, Any]], horizon_days: int = 30
) -> Dict[str, Any]:
    """
    history: list of {"date": datetime, "amount": float} - daily total expense.
    Returns {"engine": "prophet"|"trend_fallback", "forecast": [{"date","amount"}...],
             "next_month_total": float, "trend": "up"|"down"|"flat"}
    """
    if not history:
        return {"engine": "none", "forecast": [], "next_month_total": 0.0, "trend": "flat"}

    df = pd.DataFrame(history).sort_values("date")
    df["date"] = pd.to_datetime(df["date"])

    # Fill missing days with 0 so seasonality/trend isn't distorted by gaps
    full_idx = pd.date_range(df["date"].min(), df["date"].max(), freq="D")
    df = df.set_index("date").reindex(full_idx, fill_value=0).rename_axis("date").reset_index()

    if _HAS_PROPHET and len(df) >= 14:
        try:
            return _forecast_prophet(df, horizon_days)
        except Exception:
            pass  # fall through to statistical fallback

    return _forecast_trend_fallback(df, horizon_days)


def _forecast_prophet(df: pd.DataFrame, horizon_days: int) -> Dict[str, Any]:
    m = Prophet(
        yearly_seasonality=False,
        weekly_seasonality=True,
        daily_seasonality=False,
        interval_width=0.8,
    )
    prophet_df = df.rename(columns={"date": "ds", "amount": "y"})
    m.fit(prophet_df)
    future = m.make_future_dataframe(periods=horizon_days)
    fc = m.predict(future)
    tail = fc.tail(horizon_days)

    forecast = [
        {"date": row.ds.strftime("%Y-%m-%d"), "amount": float(max(0.0, round(row.yhat, 2)))}
        for row in tail.itertuples()
    ]
    total = sum(f["amount"] for f in forecast)
    trend = _classify_trend(df["amount"].values[-14:], [f["amount"] for f in forecast[:14]])

    return {"engine": "prophet", "forecast": forecast, "next_month_total": round(total, 2), "trend": trend}


def _forecast_trend_fallback(df: pd.DataFrame, horizon_days: int) -> Dict[str, Any]:
    y = df["amount"].values.astype(float)
    n = len(y)

    window = min(n, 60)
    y_recent = y[-window:]
    x = np.arange(window)
    if window >= 2 and y_recent.std() > 0:
        slope, intercept = np.polyfit(x, y_recent, 1)
    else:
        slope, intercept = 0.0, (y_recent.mean() if window else 0.0)

    df["weekday"] = df["date"].dt.weekday
    weekday_means = df.groupby("weekday")["amount"].mean()
    overall_mean = df["amount"].mean()
    weekday_effect = (weekday_means - overall_mean).to_dict()

    last_date = df["date"].max()
    forecast = []
    for i in range(1, horizon_days + 1):
        future_date = last_date + timedelta(days=i)
        base = intercept + slope * (window - 1 + i)
        seasonal = weekday_effect.get(future_date.weekday(), 0.0)
        amount = float(max(0.0, base + seasonal))
        forecast.append({"date": future_date.strftime("%Y-%m-%d"), "amount": round(amount, 2)})

    total = sum(f["amount"] for f in forecast)
    trend = "up" if slope > 0.5 else ("down" if slope < -0.5 else "flat")

    return {
        "engine": "trend_fallback",
        "forecast": forecast,
        "next_month_total": round(total, 2),
        "trend": trend,
    }


def _classify_trend(recent_actual: np.ndarray, near_forecast: List[float]) -> str:
    if len(recent_actual) == 0 or len(near_forecast) == 0:
        return "flat"
    delta = np.mean(near_forecast) - np.mean(recent_actual)
    if delta > np.mean(recent_actual) * 0.05:
        return "up"
    if delta < -np.mean(recent_actual) * 0.05:
        return "down"
    return "flat"
