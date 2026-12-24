"""
Professional ReportLab PDF Report Generator for TAXGUIDE AI.
Supports English, Telugu, and Hindi reports with financial summary,
income breakdown, deduction breakdown, Old vs New regime comparison,
and AI optimization opportunities.
"""

import io
import os
from datetime import datetime
from typing import Any, Dict, List

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

FONT_PATHS = {
    "en": "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "en_bold": "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "hi": "/usr/share/fonts/truetype/lohit-devanagari/Lohit-Devanagari.ttf",
    "te": "/usr/share/fonts/truetype/lohit-telugu/Lohit-Telugu.ttf",
}

PDF_LABELS = {
    "en": {
        "title": "TAXGUIDE AI - Comprehensive Tax Planning Report",
        "subtitle": "Your Intelligent Partner in Tax Planning",
        "taxpayer": "Taxpayer Profile",
        "fy": "Financial Year",
        "summary": "Executive Financial Summary",
        "income_breakdown": "Income Breakdown",
        "deduction_breakdown": "Deduction Breakdown",
        "regime_comparison": "Old vs New Tax Regime Comparison",
        "optimizations": "AI Tax Optimization Opportunities",
        "metric": "Metric",
        "old_regime": "Old Regime",
        "new_regime": "New Regime",
        "gross_income": "Gross Annual Income",
        "eligible_deductions": "Eligible Deductions",
        "taxable_income": "Taxable Income",
        "tax_before_rebate": "Tax Before Rebate",
        "rebate_87a": "Rebate u/s 87A",
        "surcharge": "Surcharge",
        "cess": "Health & Education Cess (4%)",
        "final_tax": "Final Estimated Tax",
        "effective_rate": "Effective Tax Rate",
        "recommended": "Recommended Regime",
        "potential_savings": "Potential Tax Savings",
        "category": "Category",
        "title_col": "Description",
        "amount": "Annual Amount (INR)",
        "section": "Section",
        "impact": "Est. Tax Saving",
    },
    "te": {
        "title": "TAXGUIDE AI - పన్ను ప్రణాళిక నివేదిక",
        "subtitle": "పన్ను ప్రణాళికలో మీ తెలివైన భాగస్వామి",
        "taxpayer": "పన్ను చెల్లింపుదారు వివరాలు",
        "fy": "ఆర్థిక సంవత్సరం",
        "summary": "ఆర్థిక సారాంశం",
        "income_breakdown": "ఆదాయ వివరాలు",
        "deduction_breakdown": "మినహాయింపుల వివరాలు",
        "regime_comparison": "పాత vs కొత్త పన్ను విధానం పోలిక",
        "optimizations": "AI పన్ను ఆదా అవకాశాలు",
        "metric": "వివరం",
        "old_regime": "పాత విధానం",
        "new_regime": "కొత్త విధానం",
        "gross_income": "మొత్తం వార్షిక ఆదాయం",
        "eligible_deductions": "అర్హమైన మినహాయింపులు",
        "taxable_income": "పన్ను విధించదగిన ఆదాయం",
        "tax_before_rebate": "రిబేట్ ముందు పన్ను",
        "rebate_87a": "సెక్షన్ 87A రిబేట్",
        "surcharge": "సర్‌ఛార్జ్",
        "cess": "ఆరోగ్య & విద్యా సెస్ (4%)",
        "final_tax": "తుది అంచనా పన్ను",
        "effective_rate": "ప్రభావవంతమైన పన్ను రేటు",
        "recommended": "సిఫార్సు చేసిన విధానం",
        "potential_savings": "అంచనా పన్ను ఆదా",
        "category": "వర్గం",
        "title_col": "వివరణ",
        "amount": "వార్షిక మొత్తం (INR)",
        "section": "సెక్షన్",
        "impact": "అంచనా ఆదా",
    },
    "hi": {
        "title": "TAXGUIDE AI - कर नियोजन रिपोर्ट",
        "subtitle": "कर नियोजन में आपका बुद्धिमान साथी",
        "taxpayer": "करदाता विवरण",
        "fy": "वित्तीय वर्ष",
        "summary": "वित्तीय सारांश",
        "income_breakdown": "आय का विवरण",
        "deduction_breakdown": "कटौती का विवरण",
        "regime_comparison": "पुरानी बनाम नई कर व्यवस्था तुलना",
        "optimizations": "AI कर बचत अवसर",
        "metric": "विवरण",
        "old_regime": "पुरानी व्यवस्था",
        "new_regime": "नई व्यवस्था",
        "gross_income": "कुल वार्षिक आय",
        "eligible_deductions": "पात्र कटौती",
        "taxable_income": "कर योग्य आय",
        "tax_before_rebate": "छूट से पहले कर",
        "rebate_87a": "धारा 87A छूट",
        "surcharge": "सरचार्ज",
        "cess": "स्वास्थ्य एवं शिक्षा उपकर (4%)",
        "final_tax": "अंतिम अनुमानित कर",
        "effective_rate": "प्रभावी कर दर",
        "recommended": "अनुशंसित व्यवस्था",
        "potential_savings": "संभावित कर बचत",
        "category": "श्रेणी",
        "title_col": "विवरण",
        "amount": "वार्षिक राशि (INR)",
        "section": "धारा",
        "impact": "अनुमानित बचत",
    },
}


def _register_fonts() -> Dict[str, str]:
    registered = {"en": "Helvetica", "en_bold": "Helvetica-Bold", "hi": "Helvetica", "te": "Helvetica"}
    if os.path.exists(FONT_PATHS["en"]):
        pdfmetrics.registerFont(TTFont("DejaVuSans", FONT_PATHS["en"]))
        registered["en"] = "DejaVuSans"
    if os.path.exists(FONT_PATHS["en_bold"]):
        pdfmetrics.registerFont(TTFont("DejaVuSans-Bold", FONT_PATHS["en_bold"]))
        registered["en_bold"] = "DejaVuSans-Bold"
    if os.path.exists(FONT_PATHS["hi"]):
        pdfmetrics.registerFont(TTFont("LohitDeva", FONT_PATHS["hi"]))
        registered["hi"] = "LohitDeva"
    if os.path.exists(FONT_PATHS["te"]):
        pdfmetrics.registerFont(TTFont("LohitTelu", FONT_PATHS["te"]))
        registered["te"] = "LohitTelu"
    return registered


def _fmt_inr(value: float) -> str:
    return f"INR {value:,.2f}"


def generate_tax_pdf(
    user: Dict[str, Any],
    incomes: List[Dict[str, Any]],
    deductions: List[Dict[str, Any]],
    comparison: Dict[str, Any],
    optimizations: List[Dict[str, Any]],
    language: str = "en",
) -> bytes:
    lang = language if language in PDF_LABELS else "en"
    labels = PDF_LABELS[lang]
    fonts = _register_fonts()
    active_font = fonts.get(lang, fonts["en"])
    latin_font = fonts["en"]
    latin_bold = fonts["en_bold"]

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=16 * mm,
        leftMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "TGTitle",
        parent=styles["Title"],
        fontName=active_font,
        fontSize=16,
        textColor=colors.HexColor("#0A192F"),
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "TGSub",
        parent=styles["Normal"],
        fontName=active_font,
        fontSize=10,
        textColor=colors.HexColor("#059669"),
        spaceAfter=12,
    )
    h2_style = ParagraphStyle(
        "TGH2",
        parent=styles["Heading2"],
        fontName=active_font,
        fontSize=12,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "TGBody",
        parent=styles["Normal"],
        fontName=active_font,
        fontSize=9,
        textColor=colors.HexColor("#334155"),
        leading=13,
    )

    elements = [
        Paragraph(labels["title"], title_style),
        Paragraph(labels["subtitle"], subtitle_style),
        Paragraph(
            f"{labels['taxpayer']}: {user.get('full_name', '')} ({user.get('email', '')}) | "
            f"{labels['fy']}: FY {comparison.get('financial_year', '2025-26')} | "
            f"Generated: {datetime.now().strftime('%d %b %Y')}",
            body_style,
        ),
        Spacer(1, 8),
    ]

    old_r = comparison["old_regime"]
    new_r = comparison["new_regime"]

    # Executive summary & Regime comparison table
    elements.append(Paragraph(labels["regime_comparison"], h2_style))
    comp_rows = [
        [Paragraph(labels["metric"], body_style), Paragraph(labels["old_regime"], body_style), Paragraph(labels["new_regime"], body_style)],
        [Paragraph(labels["gross_income"], body_style), _fmt_inr(old_r["gross_income"]), _fmt_inr(new_r["gross_income"])],
        [Paragraph(labels["eligible_deductions"], body_style), _fmt_inr(old_r["eligible_deductions"]), _fmt_inr(new_r["eligible_deductions"])],
        [Paragraph(labels["taxable_income"], body_style), _fmt_inr(old_r["taxable_income"]), _fmt_inr(new_r["taxable_income"])],
        [Paragraph(labels["tax_before_rebate"], body_style), _fmt_inr(old_r["tax_before_rebate"]), _fmt_inr(new_r["tax_before_rebate"])],
        [Paragraph(labels["rebate_87a"], body_style), _fmt_inr(old_r["rebate_87a"]), _fmt_inr(new_r["rebate_87a"])],
        [Paragraph(labels["surcharge"], body_style), _fmt_inr(old_r["surcharge"]), _fmt_inr(new_r["surcharge"])],
        [Paragraph(labels["cess"], body_style), _fmt_inr(old_r["cess"]), _fmt_inr(new_r["cess"])],
        [Paragraph(labels["final_tax"], body_style), _fmt_inr(old_r["final_tax"]), _fmt_inr(new_r["final_tax"])],
        [Paragraph(labels["effective_rate"], body_style), f"{old_r['effective_rate']}%", f"{new_r['effective_rate']}%"],
    ]

    comp_table = Table(comp_rows, colWidths=[78 * mm, 48 * mm, 48 * mm])
    comp_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0A192F")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 1), (-1, -1), latin_font),
                ("FONTNAME", (0, -2), (-1, -2), latin_bold),
                ("BACKGROUND", (0, -2), (-1, -2), colors.HexColor("#ECFDF5")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("PADDING", (0, 0), (-1, -1), 6),
                ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
            ]
        )
    )
    elements.append(comp_table)
    elements.append(Spacer(1, 6))
    elements.append(
        Paragraph(
            f"{labels['recommended']}: {comparison['recommended_regime'].upper()} | "
            f"{labels['potential_savings']}: {_fmt_inr(comparison['potential_savings'])}",
            subtitle_style,
        )
    )

    # Income breakdown
    elements.append(Paragraph(labels["income_breakdown"], h2_style))
    inc_rows = [[Paragraph(labels["category"], body_style), Paragraph(labels["title_col"], body_style), Paragraph(labels["amount"], body_style)]]
    for inc in incomes:
        amt = float(inc["amount"]) * (12 if inc.get("frequency") == "monthly" else 1)
        inc_rows.append([inc["category"].replace("_", " ").title(), inc["title"], _fmt_inr(amt)])
    if len(inc_rows) == 1:
        inc_rows.append(["-", "No income records added", _fmt_inr(0)])

    inc_table = Table(inc_rows, colWidths=[40 * mm, 88 * mm, 46 * mm])
    inc_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E293B")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 1), (-1, -1), latin_font),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("PADDING", (0, 0), (-1, -1), 5),
                ("ALIGN", (2, 1), (2, -1), "RIGHT"),
            ]
        )
    )
    elements.append(inc_table)

    # Deduction breakdown
    elements.append(Paragraph(labels["deduction_breakdown"], h2_style))
    ded_rows = [[Paragraph(labels["section"], body_style), Paragraph(labels["title_col"], body_style), Paragraph(labels["amount"], body_style)]]
    for ded in deductions:
        ded_rows.append([ded["section"], ded["title"], _fmt_inr(float(ded["amount"]))])
    if len(ded_rows) == 1:
        ded_rows.append(["-", "No deductions added", _fmt_inr(0)])

    ded_table = Table(ded_rows, colWidths=[32 * mm, 96 * mm, 46 * mm])
    ded_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E293B")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 1), (-1, -1), latin_font),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("PADDING", (0, 0), (-1, -1), 5),
                ("ALIGN", (2, 1), (2, -1), "RIGHT"),
            ]
        )
    )
    elements.append(ded_table)

    # Optimization opportunities
    if optimizations:
        elements.append(Paragraph(labels["optimizations"], h2_style))
        opt_rows = [[Paragraph(labels["section"], body_style), Paragraph(labels["title_col"], body_style), Paragraph(labels["impact"], body_style)]]
        for opt in optimizations:
            opt_rows.append([opt["section"], opt["title"], _fmt_inr(float(opt["estimated_tax_saving"]))])
        opt_table = Table(opt_rows, colWidths=[32 * mm, 96 * mm, 46 * mm])
        opt_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#059669")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 1), (-1, -1), latin_font),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ("PADDING", (0, 0), (-1, -1), 5),
                    ("ALIGN", (2, 1), (2, -1), "RIGHT"),
                ]
            )
        )
        elements.append(opt_table)

    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()
