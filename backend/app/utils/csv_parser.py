"""
Parses uploaded bank-statement CSVs into transaction dicts ready to persist.

Bank export formats vary a lot, so instead of requiring an exact column
schema, this does fuzzy header matching against common aliases banks use
for date / description / debit / credit / amount columns.
"""
from __future__ import annotations

import io
from datetime import datetime
from typing import List, Dict, Any

import pandas as pd

DATE_ALIASES = ["date", "txn date", "transaction date", "value date"]
DESC_ALIASES = ["description", "narration", "particulars", "details", "merchant"]
DEBIT_ALIASES = ["debit", "withdrawal", "withdrawal amt", "debit amount"]
CREDIT_ALIASES = ["credit", "deposit", "deposit amt", "credit amount"]
AMOUNT_ALIASES = ["amount", "transaction amount", "txn amount"]


def _find_column(columns: List[str], aliases: List[str]) -> str | None:
    normalized = {c.strip().lower(): c for c in columns}
    for alias in aliases:
        if alias in normalized:
            return normalized[alias]
    # loose contains-match fallback
    for col_lower, original in normalized.items():
        if any(alias in col_lower for alias in aliases):
            return original
    return None


def parse_bank_statement(file_bytes: bytes) -> List[Dict[str, Any]]:
    """Returns a list of dicts: {date, description, amount, type}
    type is "income" for credits, "expense" for debits.
    Rows that can't be parsed are skipped silently and counted by the caller.
    """
    df = pd.read_csv(io.BytesIO(file_bytes))
    columns = list(df.columns)

    date_col = _find_column(columns, DATE_ALIASES)
    desc_col = _find_column(columns, DESC_ALIASES)
    debit_col = _find_column(columns, DEBIT_ALIASES)
    credit_col = _find_column(columns, CREDIT_ALIASES)
    amount_col = _find_column(columns, AMOUNT_ALIASES)

    if not date_col or not desc_col:
        raise ValueError(
            "Could not detect date/description columns. Expected headers like "
            "'Date' and 'Description'/'Narration'."
        )

    results = []
    for _, row in df.iterrows():
        try:
            date_val = pd.to_datetime(row[date_col], dayfirst=True, errors="coerce")
            if pd.isna(date_val):
                continue
            description = str(row[desc_col]).strip()

            amount = None
            txn_type = "expense"

            if debit_col and not pd.isna(row.get(debit_col)) and float(row.get(debit_col) or 0) > 0:
                amount = float(row[debit_col])
                txn_type = "expense"
            elif credit_col and not pd.isna(row.get(credit_col)) and float(row.get(credit_col) or 0) > 0:
                amount = float(row[credit_col])
                txn_type = "income"
            elif amount_col and not pd.isna(row.get(amount_col)):
                raw = float(row[amount_col])
                amount = abs(raw)
                txn_type = "income" if raw > 0 else "expense"

            if amount is None or amount <= 0:
                continue

            results.append({
                "date": date_val.to_pydatetime(),
                "description": description,
                "amount": round(amount, 2),
                "type": txn_type,
            })
        except (ValueError, TypeError):
            continue

    return results
