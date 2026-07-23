SYMBOLS = {
    "INR": "\u20b9",
    "USD": "$",
    "EUR": "\u20ac",
    "GBP": "\u00a3",
    "JPY": "\u00a5",
    "AUD": "A$",
    "CAD": "C$",
}


def format_amount(amount: float, currency: str = "INR") -> str:
    symbol = SYMBOLS.get(currency, currency + " ")
    if currency == "INR":
        # Indian numbering (lakh/crore grouping)
        return f"{symbol}{_indian_grouping(amount)}"
    return f"{symbol}{amount:,.2f}"


def _indian_grouping(amount: float) -> str:
    negative = amount < 0
    amount = abs(amount)
    whole = int(amount)
    frac = round((amount - whole) * 100)
    s = str(whole)
    if len(s) <= 3:
        grouped = s
    else:
        last3 = s[-3:]
        rest = s[:-3]
        parts = []
        while len(rest) > 2:
            parts.insert(0, rest[-2:])
            rest = rest[:-2]
        if rest:
            parts.insert(0, rest)
        grouped = ",".join(parts) + "," + last3
    result = f"{grouped}.{frac:02d}"
    return f"-{result}" if negative else result
