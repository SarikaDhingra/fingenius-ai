import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, Float

from app.core.database import Base


def gen_uuid():
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=gen_uuid)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)

    currency = Column(String, default="INR")
    monthly_income = Column(Float, default=0.0)
    risk_tolerance = Column(String, default="moderate")  # conservative | moderate | aggressive

    created_at = Column(DateTime, default=datetime.utcnow)
