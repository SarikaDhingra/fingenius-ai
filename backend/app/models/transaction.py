import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, Float, ForeignKey, Boolean
from sqlalchemy.orm import relationship

from app.core.database import Base

CATEGORIES = [
    "Food", "Rent", "Travel", "Shopping", "Healthcare",
    "Entertainment", "Bills", "Education", "Income", "Other",
]


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)

    type = Column(String, nullable=False)  # "income" | "expense"
    amount = Column(Float, nullable=False)
    merchant = Column(String, nullable=True)
    description = Column(String, nullable=True)
    category = Column(String, nullable=True)
    category_source = Column(String, default="manual")  # manual | ai
    location = Column(String, nullable=True)

    date = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)

    is_flagged = Column(Boolean, default=False)  # fraud / anomaly flag

    user = relationship("User", backref="transactions")
