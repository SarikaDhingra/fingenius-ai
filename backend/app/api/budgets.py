from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.budget import Budget
from app.models.goal import Goal
from app.models.transaction import Transaction
from app.schemas.budget import (
    BudgetCreate, BudgetOut, GoalCreate, GoalOut, GoalContribution,
)

router = APIRouter(tags=["budgets"])


def _budget_with_status(budget: Budget, db: Session, user_id: str) -> BudgetOut:
    txns = db.query(Transaction).filter(
        Transaction.user_id == user_id,
        Transaction.type == "expense",
        Transaction.category == budget.category,
    ).all()
    spent = sum(t.amount for t in txns if t.date.strftime("%Y-%m") == budget.month)
    remaining = budget.monthly_limit - spent
    pct = (spent / budget.monthly_limit * 100) if budget.monthly_limit else 0

    status = "on_track"
    if pct >= 100:
        status = "over_budget"
    elif pct >= 80:
        status = "warning"

    out = BudgetOut.model_validate(budget)
    out.spent = round(spent, 2)
    out.remaining = round(remaining, 2)
    out.percent_used = round(pct, 1)
    out.status = status
    return out


@router.get("/budgets", response_model=List[BudgetOut])
def list_budgets(
    month: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    month = month or datetime.utcnow().strftime("%Y-%m")
    budgets = db.query(Budget).filter(Budget.user_id == current_user.id, Budget.month == month).all()
    return [_budget_with_status(b, db, current_user.id) for b in budgets]


@router.post("/budgets", response_model=BudgetOut, status_code=201)
def create_budget(
    payload: BudgetCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = db.query(Budget).filter(
        Budget.user_id == current_user.id,
        Budget.category == payload.category,
        Budget.month == payload.month,
    ).first()
    if existing:
        existing.monthly_limit = payload.monthly_limit
        db.commit()
        db.refresh(existing)
        return _budget_with_status(existing, db, current_user.id)

    budget = Budget(user_id=current_user.id, **payload.model_dump())
    db.add(budget)
    db.commit()
    db.refresh(budget)
    return _budget_with_status(budget, db, current_user.id)


@router.delete("/budgets/{budget_id}", status_code=204)
def delete_budget(budget_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    budget = db.query(Budget).filter(Budget.id == budget_id, Budget.user_id == current_user.id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found.")
    db.delete(budget)
    db.commit()
    return None


# ---- Goals ----

def _goal_out(goal: Goal) -> GoalOut:
    out = GoalOut.model_validate(goal)
    out.percent_complete = round(min(100, (goal.saved_amount / goal.target_amount * 100)), 1) if goal.target_amount else 0
    out.target_date = goal.target_date.strftime("%Y-%m-%d") if goal.target_date else None
    return out


@router.get("/goals", response_model=List[GoalOut])
def list_goals(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goals = db.query(Goal).filter(Goal.user_id == current_user.id).all()
    return [_goal_out(g) for g in goals]


@router.post("/goals", response_model=GoalOut, status_code=201)
def create_goal(payload: GoalCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    target_date = datetime.strptime(payload.target_date, "%Y-%m-%d") if payload.target_date else None
    goal = Goal(
        user_id=current_user.id, name=payload.name, target_amount=payload.target_amount,
        saved_amount=payload.saved_amount, target_date=target_date, icon=payload.icon,
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return _goal_out(goal)


@router.post("/goals/{goal_id}/contribute", response_model=GoalOut)
def contribute_to_goal(
    goal_id: str, payload: GoalContribution,
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db),
):
    goal = db.query(Goal).filter(Goal.id == goal_id, Goal.user_id == current_user.id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    goal.saved_amount += payload.amount
    db.commit()
    db.refresh(goal)
    return _goal_out(goal)


@router.delete("/goals/{goal_id}", status_code=204)
def delete_goal(goal_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = db.query(Goal).filter(Goal.id == goal_id, Goal.user_id == current_user.id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    db.delete(goal)
    db.commit()
    return None
