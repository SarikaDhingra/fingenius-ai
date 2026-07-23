from datetime import datetime
from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.transaction import Transaction
from app.models.budget import Budget
from app.schemas.transaction import TransactionOut

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary")
def get_summary(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    now = datetime.utcnow()
    month_key = now.strftime("%Y-%m")

    all_txns = db.query(Transaction).filter(Transaction.user_id == current_user.id).all()

    month_txns = [t for t in all_txns if t.date.strftime("%Y-%m") == month_key]
    month_income = sum(t.amount for t in month_txns if t.type == "income")
    month_expense = sum(t.amount for t in month_txns if t.type == "expense")

    total_income_all_time = sum(t.amount for t in all_txns if t.type == "income")
    total_expense_all_time = sum(t.amount for t in all_txns if t.type == "expense")
    current_balance = total_income_all_time - total_expense_all_time

    category_totals = defaultdict(float)
    for t in month_txns:
        if t.type == "expense":
            category_totals[t.category or "Other"] += t.amount
    category_breakdown = [
        {"category": k, "amount": round(v, 2)}
        for k, v in sorted(category_totals.items(), key=lambda x: -x[1])
    ]

    budgets = db.query(Budget).filter(
        Budget.user_id == current_user.id, Budget.month == month_key
    ).all()
    total_budget = sum(b.monthly_limit for b in budgets)
    budget_usage_pct = round((month_expense / total_budget * 100), 1) if total_budget else 0

    recent = sorted(all_txns, key=lambda t: t.date, reverse=True)[:8]

    # last 6 months trend for the dashboard sparkline
    monthly_trend = defaultdict(lambda: {"income": 0.0, "expense": 0.0})
    for t in all_txns:
        key = t.date.strftime("%Y-%m")
        monthly_trend[key][t.type if t.type in ("income", "expense") else "expense"] += t.amount
    trend_sorted = sorted(monthly_trend.items())[-6:]
    trend = [{"month": k, **{key: round(val, 2) for key, val in v.items()}} for k, v in trend_sorted]

    return {
        "current_balance": round(current_balance, 2),
        "monthly_income": round(month_income, 2),
        "monthly_expense": round(month_expense, 2),
        "monthly_savings": round(month_income - month_expense, 2),
        "savings_rate_pct": round((month_income - month_expense) / month_income * 100, 1) if month_income else 0,
        "budget_usage_pct": budget_usage_pct,
        "category_breakdown": category_breakdown,
        "recent_transactions": [TransactionOut.model_validate(t) for t in recent],
        "monthly_trend": trend,
        "currency": current_user.currency,
    }
