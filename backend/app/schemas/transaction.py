from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class TransactionCreate(BaseModel):
    type: str = Field(pattern="^(income|expense)$")
    amount: float = Field(gt=0)
    merchant: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None  # if omitted, AI will categorize it
    location: Optional[str] = None
    date: Optional[datetime] = None


class TransactionUpdate(BaseModel):
    type: Optional[str] = None
    amount: Optional[float] = None
    merchant: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    location: Optional[str] = None
    date: Optional[datetime] = None


class TransactionOut(BaseModel):
    id: str
    type: str
    amount: float
    merchant: Optional[str]
    description: Optional[str]
    category: Optional[str]
    category_source: str
    location: Optional[str]
    date: datetime
    is_flagged: bool

    class Config:
        from_attributes = True


class CSVUploadResult(BaseModel):
    imported: int
    skipped: int
    flagged_for_review: int
