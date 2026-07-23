"""
Estimates a "Financial Health Score" from the user's own transaction
behavior (payment consistency, spending-to-income ratio, savings rate,
budget adherence). This is explicitly NOT a credit bureau score - it is a
transparent, explainable proxy built only from data the user already gave
the app, with the calculation shown so nothing is a black box.
"""
from collections import defaultdict
from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.transaction import Transaction
from app.models.budget import Budget

router = APIRouter(prefix="/credit-health", tags=["credit-health"])


@router.get("/estimate")
def estimate_financial_health(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    txns = db.query(Transaction).filter(Transaction.user_id == current_user.id).all()

    if len(txns) < 5:
        return {
            "score": None,
            "factors": [],
            "message": "Add more transaction history (at least a few weeks) to generate a meaningful financial health estimate.",
        }

    months = defaultdict(lambda: {"income": 0.0, "expense": 0.0, "bills_paid": 0})
    for t in txns:
        key = t.date.strftime("%Y-%m")
        months[key][t.type if t.type in ("income", "expense") else "expense"] += t.amount
        if t.category == "Bills" and t.type == "expense":
            months[key]["bills_paid"] += 1

    sorted_months = sorted(months.items())
    factors = []

    # 1. Bill payment consistency (proxy for "payment history")
    months_with_bills = sum(1 for _, m in sorted_months if m["bills_paid"] > 0)
    bill_consistency = months_with_bills / len(sorted_months) if sorted_months else 0
    bill_score = round(bill_consistency * 100)
    factors.append({
        "name": "Bill Payment Consistency",
        "score": bill_score,
        "weight": 0.35,
        "explanation": "Based on how consistently 'Bills' category payments appear across your tracked months. Real credit scores weigh actual on-time payment history most heavily.",
    })

    # 2. Spending-to-income ratio (proxy for "utilization")
    ratios = [m["expense"] / m["income"] for _, m in sorted_months if m["income"] > 0]
    avg_ratio = sum(ratios) / len(ratios) if ratios else 1.0
    utilization_score = max(0, min(100, round((1 - min(avg_ratio, 1.5) / 1.5) * 100)))
    factors.append({
        "name": "Spending-to-Income Ratio",
        "score": utilization_score,
        "weight": 0.30,
        "explanation": f"On average you spend {avg_ratio*100:.0f}% of tracked income. Keeping this well under 100%, similar to keeping credit utilization low, tends to reflect healthier financial habits.",
    })

    # 3. Savings rate trend
    savings_rates = [
        (m["income"] - m["expense"]) / m["income"]
        for _, m in sorted_months if m["income"] > 0
    ]
    avg_savings_rate = sum(savings_rates) / len(savings_rates) if savings_rates else 0
    savings_score = max(0, min(100, round((avg_savings_rate + 0.2) / 0.5 * 100)))
    factors.append({
        "name": "Savings Consistency",
        "score": savings_score,
        "weight": 0.20,
        "explanation": f"Average monthly savings rate of {avg_savings_rate*100:.0f}%. Consistent positive savings is a strong indicator of financial resilience.",
    })

    # 4. Tracking history length (proxy for "length of history")
    history_months = len(sorted_months)
    history_score = min(100, round(history_months / 12 * 100))
    factors.append({
        "name": "Tracking History Length",
        "score": history_score,
        "weight": 0.15,
        "explanation": f"{history_months} month(s) of tracked activity. Longer, consistent histories generally provide a more reliable financial picture.",
    })

    overall = sum(f["score"] * f["weight"] for f in factors)

    return {
        "score": round(overall),
        "factors": factors,
        "disclaimer": (
            "This is an educational estimate of financial habits derived only "
            "from your tracked transactions in this app. It is NOT your "
            "official credit score and is not calculated by, or reported to, "
            "any credit bureau."
        ),
    }
