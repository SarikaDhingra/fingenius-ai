from typing import Optional

from pydantic import BaseModel, Field


class BudgetCreate(BaseModel):
    category: str
    monthly_limit: float = Field(gt=0)
    month: str  # "YYYY-MM"


class BudgetOut(BaseModel):
    id: str
    category: str
    monthly_limit: float
    month: str
    spent: float = 0.0
    remaining: float = 0.0
    percent_used: float = 0.0
    status: str = "on_track"  # on_track | warning | over_budget

    class Config:
        from_attributes = True


class GoalCreate(BaseModel):
    name: str
    target_amount: float = Field(gt=0)
    saved_amount: float = 0.0
    target_date: Optional[str] = None
    icon: str = "target"


class GoalOut(BaseModel):
    id: str
    name: str
    target_amount: float
    saved_amount: float
    target_date: Optional[str]
    icon: str
    percent_complete: float = 0.0

    class Config:
        from_attributes = True


class GoalContribution(BaseModel):
    amount: float = Field(gt=0)
