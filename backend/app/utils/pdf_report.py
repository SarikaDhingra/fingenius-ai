"""
Generates a downloadable monthly financial report PDF: spending summary,
budget utilization, savings trend, and AI-generated insights text.
"""
from __future__ import annotations

import io
from typing import List, Dict, Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable,
)

INK = colors.HexColor("#0E1E33")
BRASS = colors.HexColor("#B98A3E")
LEDGER_LINE = colors.HexColor("#CFE0C9")
MUTED = colors.HexColor("#5B6B66")


def build_monthly_report(
    user_name: str,
    month_label: str,
    currency_symbol: str,
    total_income: float,
    total_expense: float,
    savings: float,
    category_breakdown: List[Dict[str, Any]],
    budgets: List[Dict[str, Any]],
    insights: List[str],
) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        topMargin=22 * mm, bottomMargin=18 * mm, leftMargin=18 * mm, rightMargin=18 * mm,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("TitleFin", parent=styles["Title"], textColor=INK, fontSize=22, spaceAfter=2)
    sub_style = ParagraphStyle("SubFin", parent=styles["Normal"], textColor=MUTED, fontSize=10, spaceAfter=14)
    h2 = ParagraphStyle("H2Fin", parent=styles["Heading2"], textColor=INK, fontSize=13, spaceBefore=14, spaceAfter=6)
    body = ParagraphStyle("BodyFin", parent=styles["Normal"], fontSize=10, textColor=colors.HexColor("#1C2B27"), leading=15)

    story = [
        Paragraph("FinGenius AI — Monthly Financial Report", title_style),
        Paragraph(f"{user_name} &nbsp;&bull;&nbsp; {month_label}", sub_style),
        HRFlowable(width="100%", color=LEDGER_LINE, thickness=1),
        Spacer(1, 10),
    ]

    summary_data = [
        ["Total Income", "Total Expenses", "Net Savings"],
        [
            f"{currency_symbol}{total_income:,.2f}",
            f"{currency_symbol}{total_expense:,.2f}",
            f"{currency_symbol}{savings:,.2f}",
        ],
    ]
    summary_table = Table(summary_data, colWidths=[170, 170, 170])
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), INK),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("FONTSIZE", (0, 1), (-1, 1), 14),
        ("TEXTCOLOR", (0, 1), (-1, 1), INK),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
        ("TOPPADDING", (0, 0), (-1, 0), 8),
        ("TOPPADDING", (0, 1), (-1, 1), 10),
        ("BOTTOMPADDING", (0, 1), (-1, 1), 10),
        ("GRID", (0, 0), (-1, -1), 0.5, LEDGER_LINE),
    ]))
    story.append(summary_table)

    if category_breakdown:
        story.append(Paragraph("Spending by Category", h2))
        rows = [["Category", "Amount", "% of Expenses"]]
        for c in category_breakdown:
            pct = (c["amount"] / total_expense * 100) if total_expense else 0
            rows.append([c["category"], f"{currency_symbol}{c['amount']:,.2f}", f"{pct:.1f}%"])
        cat_table = Table(rows, colWidths=[220, 150, 130])
        cat_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F3F7F1")),
            ("TEXTCOLOR", (0, 0), (-1, 0), INK),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("LINEBELOW", (0, 0), (-1, 0), 0.75, BRASS),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#FAFBF9")]),
            ("GRID", (0, 0), (-1, -1), 0.4, LEDGER_LINE),
            ("FONTSIZE", (0, 0), (-1, -1), 9.5),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))
        story.append(cat_table)

    if budgets:
        story.append(Paragraph("Budget Utilization", h2))
        rows = [["Category", "Budget", "Spent", "Status"]]
        for b in budgets:
            rows.append([
                b["category"], f"{currency_symbol}{b['monthly_limit']:,.2f}",
                f"{currency_symbol}{b['spent']:,.2f}", b["status"].replace("_", " ").title(),
            ])
        budget_table = Table(rows, colWidths=[160, 130, 130, 100])
        budget_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F3F7F1")),
            ("TEXTCOLOR", (0, 0), (-1, 0), INK),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("LINEBELOW", (0, 0), (-1, 0), 0.75, BRASS),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#FAFBF9")]),
            ("GRID", (0, 0), (-1, -1), 0.4, LEDGER_LINE),
            ("FONTSIZE", (0, 0), (-1, -1), 9.5),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))
        story.append(budget_table)

    if insights:
        story.append(Paragraph("AI Insights", h2))
        for tip in insights:
            story.append(Paragraph(f"&bull;&nbsp; {tip}", body))
            story.append(Spacer(1, 4))

    story.append(Spacer(1, 18))
    story.append(HRFlowable(width="100%", color=LEDGER_LINE, thickness=1))
    story.append(Spacer(1, 6))
    story.append(Paragraph(
        "Generated by FinGenius AI. This report is a decision-support tool "
        "and does not constitute licensed financial advice.",
        ParagraphStyle("Footer", parent=styles["Normal"], fontSize=8, textColor=MUTED),
    ))

    doc.build(story)
    return buffer.getvalue()
