"""
Investment Education module.

Returns general educational information about common investment vehicle
categories, plus an illustrative allocation split by declared risk
tolerance. This is explicitly framed as education, not personalized advice
- allocation percentages are widely-cited textbook starting points, not a
recommendation engine.
"""
from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/investments", tags=["investments"])

_ALLOCATIONS = {
    "conservative": {"Fixed Deposits / Debt": 55, "Mutual Funds (Index/Hybrid)": 30, "ETFs / Equity": 10, "Emergency Cash": 5},
    "moderate": {"Fixed Deposits / Debt": 30, "Mutual Funds (Index/Hybrid)": 40, "ETFs / Equity": 25, "Emergency Cash": 5},
    "aggressive": {"Fixed Deposits / Debt": 10, "Mutual Funds (Index/Hybrid)": 35, "ETFs / Equity": 50, "Emergency Cash": 5},
}

_VEHICLES = [
    {
        "name": "Fixed Deposits",
        "summary": "Lump sum locked for a fixed term at a fixed, predictable interest rate. Lowest volatility, lowest typical long-run return.",
        "typical_horizon": "Short to medium (1-3 years)",
        "risk_level": "Low",
    },
    {
        "name": "Mutual Funds (via SIP)",
        "summary": "Pooled fund bought via automated monthly investing; rupee-cost averaging smooths out volatility over time.",
        "typical_horizon": "Medium to long (3-10+ years)",
        "risk_level": "Low to High (fund-dependent)",
    },
    {
        "name": "ETFs",
        "summary": "Exchange-traded, pooled fund with intraday pricing and typically low expense ratios; requires a brokerage/demat account.",
        "typical_horizon": "Medium to long (3-10+ years)",
        "risk_level": "Low to High (fund-dependent)",
    },
]


@router.get("/education")
def get_investment_education(current_user: User = Depends(get_current_user)):
    risk = current_user.risk_tolerance if current_user.risk_tolerance in _ALLOCATIONS else "moderate"
    return {
        "risk_tolerance": risk,
        "illustrative_allocation": _ALLOCATIONS[risk],
        "vehicles": _VEHICLES,
        "disclaimer": (
            "This is general financial education based on widely-cited "
            "starting points for the stated risk tolerance. It is not "
            "personalized investment advice, and does not account for your "
            "full financial picture, tax situation, or goals. Consider "
            "speaking with a registered investment advisor before making "
            "investment decisions."
        ),
    }
