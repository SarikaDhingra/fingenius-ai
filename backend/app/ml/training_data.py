"""
Seed training data for the expense categorizer.

In a production system this would be replaced/augmented by the user's own
labelled transaction history (transfer learning per-user). For a cold start,
this hand-curated set of (merchant/description -> category) examples is
enough to get sensible predictions immediately, especially for common
Indian + global merchants.
"""

SEED_EXAMPLES = [
    # Food
    ("Starbucks", "Food"), ("Zomato order", "Food"), ("Swiggy delivery", "Food"),
    ("McDonalds", "Food"), ("Dominos Pizza", "Food"), ("Cafe Coffee Day", "Food"),
    ("Local grocery store", "Food"), ("BigBasket order", "Food"), ("Blinkit grocery", "Food"),
    ("KFC", "Food"), ("Restaurant dinner", "Food"), ("Chai tapri", "Food"),

    # Rent
    ("Monthly house rent", "Rent"), ("Rent payment to landlord", "Rent"),
    ("PG accommodation fee", "Rent"), ("Flat rent", "Rent"), ("Society maintenance", "Rent"),

    # Travel
    ("Uber ride", "Travel"), ("Ola cab", "Travel"), ("IndiGo flight ticket", "Travel"),
    ("IRCTC train booking", "Travel"), ("Petrol pump fuel", "Travel"), ("Metro card recharge", "Travel"),
    ("Rapido bike taxi", "Travel"), ("Airport parking", "Travel"), ("MakeMyTrip booking", "Travel"),

    # Shopping
    ("Amazon purchase", "Shopping"), ("Flipkart order", "Shopping"), ("Myntra fashion", "Shopping"),
    ("Zara clothing", "Shopping"), ("H&M store", "Shopping"), ("Electronics store", "Shopping"),
    ("Ikea furniture", "Shopping"), ("Decathlon sports gear", "Shopping"),

    # Healthcare
    ("Apollo pharmacy", "Healthcare"), ("Doctor consultation fee", "Healthcare"),
    ("Hospital bill", "Healthcare"), ("Health insurance premium", "Healthcare"),
    ("Dental clinic", "Healthcare"), ("Diagnostic lab test", "Healthcare"), ("Medplus medicines", "Healthcare"),

    # Entertainment
    ("Netflix subscription", "Entertainment"), ("Spotify premium", "Entertainment"),
    ("PVR movie tickets", "Entertainment"), ("BookMyShow event", "Entertainment"),
    ("Amazon Prime Video", "Entertainment"), ("Gaming purchase Steam", "Entertainment"),
    ("Concert tickets", "Entertainment"), ("Disney Hotstar", "Entertainment"),

    # Bills
    ("Electricity bill payment", "Bills"), ("Water bill", "Bills"), ("Mobile recharge Jio", "Bills"),
    ("Broadband internet bill", "Bills"), ("Gas cylinder booking", "Bills"), ("DTH recharge", "Bills"),
    ("Airtel postpaid bill", "Bills"), ("Credit card bill payment", "Bills"),

    # Education
    ("Udemy course purchase", "Education"), ("College tuition fee", "Education"),
    ("School fees payment", "Education"), ("Coursera subscription", "Education"),
    ("Book store purchase", "Education"), ("Coaching class fee", "Education"),

    # Income
    ("Monthly salary credit", "Income"), ("Freelance project payment", "Income"),
    ("Interest credited savings account", "Income"), ("Dividend payout", "Income"),
    ("Bonus payment", "Income"), ("Refund credited", "Income"), ("Rental income received", "Income"),

    # Other
    ("ATM cash withdrawal", "Other"), ("Bank service charge", "Other"),
    ("Miscellaneous payment", "Other"), ("Charity donation", "Other"), ("Gift purchase", "Other"),
]
