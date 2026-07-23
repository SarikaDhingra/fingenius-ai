from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.transaction import Transaction
from app.models.fraud_alert import FraudAlert
from app.ml.fraud_detector import score_transactions

router = APIRouter(prefix="/fraud", tags=["fraud"])


@router.post("/scan")
def scan_for_fraud(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Re-scans the user's recent expense transactions for anomalies and
    (re)generates fraud alerts. Designed to be called on-demand or after a
    CSV import / new transaction batch."""
    txns = db.query(Transaction).filter(
        Transaction.user_id == current_user.id, Transaction.type == "expense",
    ).order_by(Transaction.date.desc()).limit(200).all()

    seen_merchants = set()
    txn_dicts = []
    for t in reversed(txns):  # chronological so "new merchant" makes sense
        is_new = t.merchant not in seen_merchants if t.merchant else False
        if t.merchant:
            seen_merchants.add(t.merchant)
        txn_dicts.append({"id": t.id, "amount": t.amount, "date": t.date, "is_new_merchant": is_new})

    results = score_transactions(txn_dicts)
    by_id = {r["id"]: r for r in results}

    # Clear old alerts for these transactions, then re-flag
    txn_ids = [t.id for t in txns]
    db.query(FraudAlert).filter(FraudAlert.transaction_id.in_(txn_ids)).delete(synchronize_session=False)

    new_alerts = []
    for t in txns:
        r = by_id.get(t.id)
        if not r:
            continue
        t.is_flagged = r["is_anomaly"]
        if r["is_anomaly"]:
            severity = "high" if r["anomaly_score"] > 0.75 else "medium" if r["anomaly_score"] > 0.5 else "low"
            alert = FraudAlert(
                user_id=current_user.id, transaction_id=t.id,
                reason=r["reason"], severity=severity, anomaly_score=r["anomaly_score"],
            )
            db.add(alert)
            new_alerts.append({
                "transaction_id": t.id, "amount": t.amount, "merchant": t.merchant,
                "date": t.date.isoformat(), "reason": r["reason"], "severity": severity,
                "anomaly_score": r["anomaly_score"],
            })

    db.commit()
    return {"scanned": len(txns), "flagged": len(new_alerts), "alerts": new_alerts}


@router.get("/alerts")
def list_alerts(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    alerts = db.query(FraudAlert).filter(FraudAlert.user_id == current_user.id).order_by(
        FraudAlert.created_at.desc()
    ).all()
    return [
        {
            "id": a.id, "transaction_id": a.transaction_id, "reason": a.reason,
            "severity": a.severity, "anomaly_score": a.anomaly_score,
            "created_at": a.created_at.isoformat(),
            "merchant": a.transaction.merchant if a.transaction else None,
            "amount": a.transaction.amount if a.transaction else None,
            "date": a.transaction.date.isoformat() if a.transaction else None,
        }
        for a in alerts
    ]
