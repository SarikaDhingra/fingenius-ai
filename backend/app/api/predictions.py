from collections import defaultdict
from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.transaction import Transaction
from app.ml.forecaster import forecast_daily_spend

router = APIRouter(tags=["predictions"])


@router.get("/predictions/spending")
def predict_spending(horizon_days: int = 30, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    txns = db.query(Transaction).filter(
        Transaction.user_id == current_user.id, Transaction.type == "expense",
    ).all()

    daily_totals = defaultdict(float)
    for t in txns:
        daily_totals[t.date.date()] += t.amount

    history = [{"date": d, "amount": amt} for d, amt in sorted(daily_totals.items())]

    if len(history) < 3:
        return {
            "engine": "insufficient_data",
            "forecast": [],
            "next_month_total": 0.0,
            "trend": "flat",
            "message": "Add at least a week of transactions to unlock spending predictions.",
        }

    result = forecast_daily_spend(history, horizon_days=horizon_days)
    return result


@router.get("/predictions/savings-advisor")
def savings_advisor(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Rule-based + statistical savings suggestions - highlights the biggest,
    most actionable opportunities rather than an exhaustive audit."""
    now = datetime.utcnow()
    txns = db.query(Transaction).filter(
        Transaction.user_id == current_user.id, Transaction.type == "expense",
    ).all()

    if not txns:
        return {"suggestions": [], "potential_monthly_savings": 0.0}

    category_totals = defaultdict(float)
    merchant_counts = defaultdict(lambda: {"count": 0, "total": 0.0})
    months_seen = set()

    for t in txns:
        category_totals[t.category or "Other"] += t.amount
        months_seen.add(t.date.strftime("%Y-%m"))
        if t.merchant:
            merchant_counts[t.merchant]["count"] += 1
            merchant_counts[t.merchant]["total"] += t.amount

    num_months = max(len(months_seen), 1)

    suggestions = []
    potential_savings = 0.0

    # 1. Largest discretionary category
    discretionary = {"Entertainment", "Shopping", "Food"}
    disc_totals = {k: v for k, v in category_totals.items() if k in discretionary}
    if disc_totals:
        top_cat = max(disc_totals, key=disc_totals.get)
        monthly_avg = disc_totals[top_cat] / num_months
        if monthly_avg > 0:
            cut = monthly_avg * 0.2
            suggestions.append({
                "type": "discretionary_spending",
                "title": f"Trim {top_cat} spending by 20%",
                "detail": f"{top_cat} averages about {monthly_avg:,.0f}/month, your largest discretionary category. A 20% cut here saves more than spreading effort across smaller categories.",
                "potential_monthly_saving": round(cut, 2),
            })
            potential_savings += cut

    # 2. Recurring merchant subscriptions (frequent small-ish recurring charges)
    subscription_like = [
        (m, d) for m, d in merchant_counts.items()
        if d["count"] >= max(2, num_months) and (d["total"] / d["count"]) < 2000
    ]
    if subscription_like:
        sub_total_monthly = sum(d["total"] / num_months for _, d in subscription_like)
        names = ", ".join(m for m, _ in subscription_like[:3])
        suggestions.append({
            "type": "recurring_subscriptions",
            "title": "Review recurring subscriptions",
            "detail": f"Recurring charges from {names} add up to about {sub_total_monthly:,.0f}/month. Cancel anything unused in the last 60 days.",
            "potential_monthly_saving": round(sub_total_monthly * 0.3, 2),
        })
        potential_savings += sub_total_monthly * 0.3

    # 3. Weekend/impulse spending spike check (Food/Shopping on Sat/Sun vs weekday avg)
    weekend_disc = sum(
        t.amount for t in txns
        if t.category in discretionary and t.date.weekday() >= 5
    )
    weekday_disc = sum(
        t.amount for t in txns
        if t.category in discretionary and t.date.weekday() < 5
    )
    if weekend_disc > 0 and weekday_disc > 0:
        weekend_daily = weekend_disc / (num_months * 8.7)  # ~8.7 weekend days/month
        weekday_daily = weekday_disc / (num_months * 21.7)
        if weekend_daily > weekday_daily * 1.5:
            suggestions.append({
                "type": "weekend_spending",
                "title": "Weekend spending runs high",
                "detail": "Discretionary spending per weekend day is notably higher than on weekdays. Setting a small weekend cap can curb impulse purchases.",
                "potential_monthly_saving": round((weekend_daily - weekday_daily) * 8.7, 2),
            })
            potential_savings += (weekend_daily - weekday_daily) * 8.7

    return {
        "suggestions": suggestions,
        "potential_monthly_savings": round(potential_savings, 2),
    }
