from datetime import datetime
from collections import defaultdict

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.transaction import Transaction
from app.utils.pdf_report import build_monthly_report
from app.utils.currency import SYMBOLS
from app.api.budgets import _budget_with_status
from app.models.budget import Budget

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/monthly-pdf")
def monthly_pdf(
    month: str = Query(default=None, description="YYYY-MM, defaults to current month"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    month = month or datetime.utcnow().strftime("%Y-%m")
    txns = db.query(Transaction).filter(Transaction.user_id == current_user.id).all()
    month_txns = [t for t in txns if t.date.strftime("%Y-%m") == month]

    total_income = sum(t.amount for t in month_txns if t.type == "income")
    total_expense = sum(t.amount for t in month_txns if t.type == "expense")
    savings = total_income - total_expense

    cat_totals = defaultdict(float)
    for t in month_txns:
        if t.type == "expense":
            cat_totals[t.category or "Other"] += t.amount
    category_breakdown = [
        {"category": k, "amount": v} for k, v in sorted(cat_totals.items(), key=lambda x: -x[1])
    ]

    budgets = db.query(Budget).filter(Budget.user_id == current_user.id, Budget.month == month).all()
    budget_data = [_budget_with_status(b, db, current_user.id).model_dump() for b in budgets]

    insights = _generate_insights(total_income, total_expense, savings, category_breakdown, budget_data)

    month_label = datetime.strptime(month, "%Y-%m").strftime("%B %Y")
    pdf_bytes = build_monthly_report(
        user_name=current_user.full_name,
        month_label=month_label,
        currency_symbol=SYMBOLS.get(current_user.currency, current_user.currency + " "),
        total_income=total_income,
        total_expense=total_expense,
        savings=savings,
        category_breakdown=category_breakdown,
        budgets=budget_data,
        insights=insights,
    )

    filename = f"FinGenius_Report_{month}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _generate_insights(total_income, total_expense, savings, category_breakdown, budgets):
    insights = []
    if total_income > 0:
        rate = savings / total_income * 100
        insights.append(f"Savings rate this month: {rate:.1f}% of income.")
    if category_breakdown:
        top = category_breakdown[0]
        insights.append(f"Largest expense category was {top['category']} at {top['amount']:,.0f}.")
    for b in budgets:
        if b["status"] == "over_budget":
            insights.append(f"{b['category']} went over budget by {b['spent'] - b['monthly_limit']:,.0f}.")
    if not insights:
        insights.append("Add more transactions this month to unlock richer insights.")
    return insights


@router.post("/ocr-receipt")
async def ocr_receipt_stub():
    """Extensibility point for the 'OCR for receipts and invoices' roadmap
    item - not implemented in this build. Wire a real OCR provider
    (e.g. Tesseract, Google Vision, AWS Textract) here to turn a receipt
    photo into a draft transaction."""
    return {
        "status": "not_implemented",
        "message": "OCR receipt scanning is on the roadmap - see README Future Enhancements.",
    }
