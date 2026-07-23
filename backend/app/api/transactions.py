from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.transaction import Transaction
from app.schemas.transaction import (
    TransactionCreate, TransactionUpdate, TransactionOut, CSVUploadResult,
)
from app.ml.categorizer import predict_category
from app.utils.csv_parser import parse_bank_statement

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.get("", response_model=List[TransactionOut])
def list_transactions(
    category: Optional[str] = None,
    type: Optional[str] = None,
    limit: int = Query(200, le=1000),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Transaction).filter(Transaction.user_id == current_user.id)
    if category:
        q = q.filter(Transaction.category == category)
    if type:
        q = q.filter(Transaction.type == type)
    return q.order_by(Transaction.date.desc()).limit(limit).all()


@router.post("", response_model=TransactionOut, status_code=201)
def create_transaction(
    payload: TransactionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = payload.category
    category_source = "manual"

    if not category and payload.type == "expense":
        text = f"{payload.merchant or ''} {payload.description or ''}".strip()
        result = predict_category(text)
        category = result["category"]
        category_source = "ai"
    elif not category and payload.type == "income":
        category = "Income"
        category_source = "manual"

    txn = Transaction(
        user_id=current_user.id,
        type=payload.type,
        amount=payload.amount,
        merchant=payload.merchant,
        description=payload.description,
        category=category,
        category_source=category_source,
        location=payload.location,
        date=payload.date or datetime.utcnow(),
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)
    return txn


@router.patch("/{transaction_id}", response_model=TransactionOut)
def update_transaction(
    transaction_id: str,
    payload: TransactionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    txn = db.query(Transaction).filter(
        Transaction.id == transaction_id, Transaction.user_id == current_user.id
    ).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found.")

    updates = payload.model_dump(exclude_unset=True)
    if "category" in updates and updates["category"]:
        updates["category_source"] = "manual"  # user override
    for field, value in updates.items():
        setattr(txn, field, value)

    db.commit()
    db.refresh(txn)
    return txn


@router.delete("/{transaction_id}", status_code=204)
def delete_transaction(
    transaction_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    txn = db.query(Transaction).filter(
        Transaction.id == transaction_id, Transaction.user_id == current_user.id
    ).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found.")
    db.delete(txn)
    db.commit()
    return None


@router.post("/categorize-preview")
def categorize_preview(merchant: str = "", description: str = ""):
    """Lets the frontend show a live AI category suggestion as the user types,
    before the transaction is actually saved."""
    text = f"{merchant} {description}".strip()
    return predict_category(text)


@router.post("/upload-csv", response_model=CSVUploadResult)
async def upload_csv(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file.")

    content = await file.read()
    try:
        parsed_rows = parse_bank_statement(content)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    imported = 0
    skipped = 0
    flagged = 0

    # Flag unusually large amounts relative to the batch for manual review
    amounts = [r["amount"] for r in parsed_rows if r["type"] == "expense"]
    avg = sum(amounts) / len(amounts) if amounts else 0

    for row in parsed_rows:
        try:
            category = "Income"
            category_source = "manual"
            if row["type"] == "expense":
                result = predict_category(row["description"])
                category = result["category"]
                category_source = "ai"

            is_flagged = row["type"] == "expense" and avg > 0 and row["amount"] > avg * 4

            txn = Transaction(
                user_id=current_user.id,
                type=row["type"],
                amount=row["amount"],
                description=row["description"],
                category=category,
                category_source=category_source,
                date=row["date"],
                is_flagged=is_flagged,
            )
            db.add(txn)
            imported += 1
            if is_flagged:
                flagged += 1
        except Exception:
            skipped += 1

    db.commit()
    return CSVUploadResult(imported=imported, skipped=skipped, flagged_for_review=flagged)
