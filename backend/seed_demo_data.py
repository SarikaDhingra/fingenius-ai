"""
Seeds a demo account with ~4 months of realistic transaction history so the
dashboard, charts, predictions, and fraud detection have something
meaningful to show immediately.

Run from the backend/ directory (after the API has started at least once,
so tables exist):

    python seed_demo_data.py

Demo login: demo@fingenius.ai / demo1234
"""
import random
from datetime import datetime, timedelta

from app.core.database import SessionLocal, Base, engine
from app.core.security import hash_password
from app.models.user import User
from app.models.transaction import Transaction
from app.models.budget import Budget
from app.models.goal import Goal
from app.ml.categorizer import predict_category

random.seed(42)

MERCHANTS = {
    "Food": ["Swiggy", "Zomato", "Starbucks", "Local Grocery", "Cafe Coffee Day", "Dominos"],
    "Rent": ["Landlord - Monthly Rent"],
    "Travel": ["Uber", "Ola", "IndiGo Airlines", "Metro Card Recharge", "Petrol Pump"],
    "Shopping": ["Amazon", "Flipkart", "Myntra", "Zara", "Decathlon"],
    "Healthcare": ["Apollo Pharmacy", "City Hospital", "Practo Consultation"],
    "Entertainment": ["Netflix", "Spotify", "PVR Cinemas", "BookMyShow"],
    "Bills": ["Electricity Board", "Airtel Postpaid", "Jio Fiber", "Gas Agency"],
    "Education": ["Udemy", "Coursera", "Local Bookstore"],
}

AMOUNT_RANGES = {
    "Food": (150, 900), "Rent": (18000, 18000), "Travel": (80, 4500),
    "Shopping": (400, 6000), "Healthcare": (200, 3500), "Entertainment": (150, 1200),
    "Bills": (300, 2500), "Education": (500, 3500),
}


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == "demo@fingenius.ai").first()
        if existing:
            print("Demo user already exists - deleting and reseeding fresh data...")
            db.query(Transaction).filter(Transaction.user_id == existing.id).delete()
            db.query(Budget).filter(Budget.user_id == existing.id).delete()
            db.query(Goal).filter(Goal.user_id == existing.id).delete()
            db.delete(existing)
            db.commit()

        user = User(
            full_name="Aarav Sharma",
            email="demo@fingenius.ai",
            hashed_password=hash_password("demo1234"),
            currency="INR",
            monthly_income=85000,
            risk_tolerance="moderate",
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        today = datetime.utcnow()
        start = today - timedelta(days=120)

        day = start
        while day <= today:
            # Salary on the 1st
            if day.day == 1:
                db.add(Transaction(
                    user_id=user.id, type="income", amount=85000,
                    merchant="Employer Pvt Ltd", description="Monthly salary credit",
                    category="Income", category_source="manual", date=day,
                ))

            # Random daily expenses
            num_txns = random.choices([0, 1, 2, 3], weights=[30, 35, 25, 10])[0]
            for _ in range(num_txns):
                category = random.choice(list(MERCHANTS.keys()))
                if category == "Rent" and day.day != 3:
                    continue
                merchant = random.choice(MERCHANTS[category])
                lo, hi = AMOUNT_RANGES[category]
                amount = round(random.uniform(lo, hi), 2)
                pred = predict_category(f"{merchant} {category}")
                db.add(Transaction(
                    user_id=user.id, type="expense", amount=amount,
                    merchant=merchant, description=f"{merchant} purchase",
                    category=category, category_source="ai" if pred["is_confident"] else "manual",
                    date=day,
                ))
            day += timedelta(days=1)

        # A couple of intentional anomalies for the fraud detector to catch
        db.add(Transaction(
            user_id=user.id, type="expense", amount=42500,
            merchant="Unknown Electronics Store", description="Large electronics purchase",
            category="Shopping", category_source="ai", date=today - timedelta(days=3, hours=-2),
        ))
        db.add(Transaction(
            user_id=user.id, type="expense", amount=650,
            merchant="Night Cab Co", description="Late night ride",
            category="Travel", category_source="ai",
            date=(today - timedelta(days=5)).replace(hour=3, minute=12),
        ))

        # Budgets for current month
        month_key = today.strftime("%Y-%m")
        for category, limit in [
            ("Food", 12000), ("Shopping", 6000), ("Travel", 5000),
            ("Entertainment", 3000), ("Bills", 4000),
        ]:
            db.add(Budget(user_id=user.id, category=category, monthly_limit=limit, month=month_key))

        # Goals
        db.add(Goal(user_id=user.id, name="Emergency Fund", target_amount=300000, saved_amount=145000, icon="shield"))
        db.add(Goal(user_id=user.id, name="Goa Trip", target_amount=60000, saved_amount=22000, icon="plane"))
        db.add(Goal(user_id=user.id, name="New Laptop", target_amount=90000, saved_amount=90000, icon="laptop"))

        db.commit()
        print("Demo data seeded successfully.")
        print("Login with: demo@fingenius.ai / demo1234")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
