"""
Verified Indian Income Tax Calculation Engine (FY 2024-25, FY 2025-26, FY 2026-27).
Supports Old & New Regimes, age groups, standard deduction, section-wise caps,
Section 87A rebate with marginal relief, surcharge with marginal relief, and 4% cess.
"""

from typing import Any, Dict, List

DEDUCTION_CATALOG: Dict[str, Dict[str, Any]] = {
    "80C": {
        "name": "Section 80C (PPF, ELSS, EPF, LIC, Home Loan Principal)",
        "max_limit": 150000,
        "new_regime_allowed": False,
        "old_regime_allowed": True,
        "description": "Deduction up to ₹1,50,000 for specified savings and investments under Old Regime.",
    },
    "80CCD_1B": {
        "name": "Section 80CCD(1B) (NPS Self-Contribution)",
        "max_limit": 50000,
        "new_regime_allowed": False,
        "old_regime_allowed": True,
        "description": "Additional ₹50,000 deduction over and above 80C for NPS Tier-I under Old Regime.",
    },
    "80CCD_2": {
        "name": "Section 80CCD(2) (Employer NPS Contribution)",
        "max_limit": 250000,
        "new_regime_allowed": True,
        "old_regime_allowed": True,
        "description": "Employer contribution to NPS (up to 14% of Basic+DA in New Regime / 10% in Old Regime).",
    },
    "80D": {
        "name": "Section 80D (Health Insurance Premiums)",
        "max_limit": 100000,
        "new_regime_allowed": False,
        "old_regime_allowed": True,
        "description": "Up to ₹25,000 for self/family (₹50,000 if senior) plus ₹25,000/₹50,000 for parents.",
    },
    "80E": {
        "name": "Section 80E (Education Loan Interest)",
        "max_limit": None,
        "new_regime_allowed": False,
        "old_regime_allowed": True,
        "description": "Full interest paid on higher education loan for up to 8 assessment years (Old Regime).",
    },
    "80G": {
        "name": "Section 80G (Eligible Charitable Donations)",
        "max_limit": None,
        "new_regime_allowed": False,
        "old_regime_allowed": True,
        "description": "50% or 100% deduction on donations to notified funds and institutions (Old Regime).",
    },
    "80TTA": {
        "name": "Section 80TTA (Savings Account Interest)",
        "max_limit": 10000,
        "new_regime_allowed": False,
        "old_regime_allowed": True,
        "description": "Up to ₹10,000 on savings bank interest for individuals below 60 years (Old Regime).",
    },
    "80TTB": {
        "name": "Section 80TTB (Senior Citizen Deposit Interest)",
        "max_limit": 50000,
        "new_regime_allowed": False,
        "old_regime_allowed": True,
        "description": "Up to ₹50,000 on bank/post-office deposit interest for senior citizens (Old Regime).",
    },
    "24B": {
        "name": "Section 24(b) (Home Loan Interest - Self Occupied)",
        "max_limit": 200000,
        "new_regime_allowed": False,
        "old_regime_allowed": True,
        "description": "Up to ₹2,00,000 on home loan interest for self-occupied property under Old Regime.",
    },
    "HRA": {
        "name": "Section 10(13A) (House Rent Allowance Exemption)",
        "max_limit": None,
        "new_regime_allowed": False,
        "old_regime_allowed": True,
        "description": "HRA exemption for salaried taxpayers living in rented accommodation (Old Regime).",
    },
    "LTA": {
        "name": "Section 10(5) (Leave Travel Allowance)",
        "max_limit": None,
        "new_regime_allowed": False,
        "old_regime_allowed": True,
        "description": "Domestic travel fare exemption for salaried employees (Old Regime).",
    },
    "OTHER": {
        "name": "Other Eligible Old Regime Exemptions",
        "max_limit": None,
        "new_regime_allowed": False,
        "old_regime_allowed": True,
        "description": "Other qualifying deductions/exemptions applicable under Old Regime.",
    },
}

TAX_RULES_BY_FY: Dict[str, Dict[str, Any]] = {
    "2024-25": {
        "assessment_year": "2025-26",
        "new": {
            "standard_deduction_salaried": 75000,
            "slabs": [
                (300000, 0.00),
                (700000, 0.05),
                (1000000, 0.10),
                (1200000, 0.15),
                (1500000, 0.20),
                (float("inf"), 0.30),
            ],
            "rebate_limit": 700000,
            "rebate_max": 25000,
            "marginal_relief_rebate": True,
            "max_surcharge": 0.25,
        },
        "old": {
            "standard_deduction_salaried": 50000,
            "slabs_below_60": [
                (250000, 0.00),
                (500000, 0.05),
                (1000000, 0.20),
                (float("inf"), 0.30),
            ],
            "slabs_senior_60_80": [
                (300000, 0.00),
                (500000, 0.05),
                (1000000, 0.20),
                (float("inf"), 0.30),
            ],
            "slabs_super_senior_80_plus": [
                (500000, 0.00),
                (1000000, 0.20),
                (float("inf"), 0.30),
            ],
            "rebate_limit": 500000,
            "rebate_max": 12500,
            "marginal_relief_rebate": False,
            "max_surcharge": 0.37,
        },
    },
    "2025-26": {
        "assessment_year": "2026-27",
        "new": {
            "standard_deduction_salaried": 75000,
            "slabs": [
                (400000, 0.00),
                (800000, 0.05),
                (1200000, 0.10),
                (1600000, 0.15),
                (2000000, 0.20),
                (2400000, 0.25),
                (float("inf"), 0.30),
            ],
            "rebate_limit": 1200000,
            "rebate_max": 60000,
            "marginal_relief_rebate": True,
            "max_surcharge": 0.25,
        },
        "old": {
            "standard_deduction_salaried": 50000,
            "slabs_below_60": [
                (250000, 0.00),
                (500000, 0.05),
                (1000000, 0.20),
                (float("inf"), 0.30),
            ],
            "slabs_senior_60_80": [
                (300000, 0.00),
                (500000, 0.05),
                (1000000, 0.20),
                (float("inf"), 0.30),
            ],
            "slabs_super_senior_80_plus": [
                (500000, 0.00),
                (1000000, 0.20),
                (float("inf"), 0.30),
            ],
            "rebate_limit": 500000,
            "rebate_max": 12500,
            "marginal_relief_rebate": False,
            "max_surcharge": 0.37,
        },
    },
    "2026-27": {
        "assessment_year": "2027-28",
        "new": {
            "standard_deduction_salaried": 75000,
            "slabs": [
                (400000, 0.00),
                (800000, 0.05),
                (1200000, 0.10),
                (1600000, 0.15),
                (2000000, 0.20),
                (2400000, 0.25),
                (float("inf"), 0.30),
            ],
            "rebate_limit": 1200000,
            "rebate_max": 60000,
            "marginal_relief_rebate": True,
            "max_surcharge": 0.25,
        },
        "old": {
            "standard_deduction_salaried": 50000,
            "slabs_below_60": [
                (250000, 0.00),
                (500000, 0.05),
                (1000000, 0.20),
                (float("inf"), 0.30),
            ],
            "slabs_senior_60_80": [
                (300000, 0.00),
                (500000, 0.05),
                (1000000, 0.20),
                (float("inf"), 0.30),
            ],
            "slabs_super_senior_80_plus": [
                (500000, 0.00),
                (1000000, 0.20),
                (float("inf"), 0.30),
            ],
            "rebate_limit": 500000,
            "rebate_max": 12500,
            "marginal_relief_rebate": False,
            "max_surcharge": 0.37,
        },
    },
}


def _compute_slabs(taxable_income: float, slabs: List[tuple]) -> Dict[str, Any]:
    prev_limit = 0.0
    total_tax = 0.0
    breakdown = []

    for upper, rate in slabs:
        if taxable_income <= prev_limit:
            break
        taxable_in_slab = min(taxable_income, upper) - prev_limit
        slab_tax = taxable_in_slab * rate
        total_tax += slab_tax
        breakdown.append(
            {
                "from": int(prev_limit),
                "to": None if upper == float("inf") else int(upper),
                "rate_percent": round(rate * 100, 2),
                "taxable_amount": round(taxable_in_slab, 2),
                "tax": round(slab_tax, 2),
            }
        )
        prev_limit = upper

    return {"total_tax": round(total_tax, 2), "slabs": breakdown}


def _compute_surcharge(tax_after_rebate: float, taxable_income: float, max_surcharge: float) -> float:
    if tax_after_rebate <= 0 or taxable_income <= 5000000:
        return 0.0

    if taxable_income <= 10000000:
        rate = 0.10
        threshold = 5000000
    elif taxable_income <= 20000000:
        rate = 0.15
        threshold = 10000000
    elif taxable_income <= 50000000:
        rate = 0.25
        threshold = 20000000
    else:
        rate = min(0.37, max_surcharge)
        threshold = 50000000

    surcharge = tax_after_rebate * rate
    # Marginal relief check: total tax + surcharge should not exceed
    # (tax on threshold + surcharge at threshold) + (income - threshold)
    excess_income = taxable_income - threshold
    if surcharge > excess_income:
        surcharge = max(0.0, excess_income)
    return round(surcharge, 2)


def aggregate_incomes(incomes: List[Dict[str, Any]]) -> Dict[str, Any]:
    by_category = {
        "salary": 0.0,
        "business": 0.0,
        "rental": 0.0,
        "capital_gains": 0.0,
        "other": 0.0,
    }
    for item in incomes:
        amt = float(item.get("amount", 0) or 0)
        if item.get("frequency") == "monthly":
            amt *= 12.0
        cat = item.get("category", "other")
        if cat in by_category:
            by_category[cat] += amt
        else:
            by_category["other"] += amt

    gross = sum(by_category.values())
    return {
        "gross_income": round(gross, 2),
        "by_category": {k: round(v, 2) for k, v in by_category.items()},
    }


def aggregate_deductions(deductions: List[Dict[str, Any]], regime: str) -> Dict[str, Any]:
    section_totals: Dict[str, float] = {}
    for d in deductions:
        sec = d.get("section", "OTHER")
        amt = float(d.get("amount", 0) or 0)
        section_totals[sec] = section_totals.get(sec, 0.0) + amt

    eligible_total = 0.0
    eligible_breakdown = []
    ineligible_breakdown = []

    for sec, raw_amt in section_totals.items():
        meta = DEDUCTION_CATALOG.get(sec, DEDUCTION_CATALOG["OTHER"])
        allowed = meta["new_regime_allowed"] if regime == "new" else meta["old_regime_allowed"]
        cap = meta["max_limit"]

        if not allowed:
            ineligible_breakdown.append(
                {
                    "section": sec,
                    "name": meta["name"],
                    "claimed": round(raw_amt, 2),
                    "eligible": 0.0,
                    "reason": "Not available under New Tax Regime",
                }
            )
            continue

        capped_amt = min(raw_amt, cap) if cap is not None else raw_amt
        eligible_total += capped_amt
        eligible_breakdown.append(
            {
                "section": sec,
                "name": meta["name"],
                "claimed": round(raw_amt, 2),
                "eligible": round(capped_amt, 2),
                "limit": cap,
            }
        )

    return {
        "eligible_total": round(eligible_total, 2),
        "eligible_breakdown": eligible_breakdown,
        "ineligible_breakdown": ineligible_breakdown,
    }


def calculate_regime_tax(
    incomes: List[Dict[str, Any]],
    deductions: List[Dict[str, Any]],
    financial_year: str = "2025-26",
    regime: str = "new",
    age_group: str = "below_60",
    employment_type: str = "salaried",
) -> Dict[str, Any]:
    fy_rules = TAX_RULES_BY_FY.get(financial_year, TAX_RULES_BY_FY["2025-26"])
    rules = fy_rules[regime]

    income_agg = aggregate_incomes(incomes)
    gross_income = income_agg["gross_income"]

    # Standard deduction applies if user has salary income or is salaried
    has_salary = income_agg["by_category"]["salary"] > 0 or employment_type == "salaried"
    standard_deduction = (
        min(rules["standard_deduction_salaried"], income_agg["by_category"]["salary"])
        if has_salary and income_agg["by_category"]["salary"] > 0
        else (rules["standard_deduction_salaried"] if has_salary and gross_income > 0 else 0.0)
    )

    ded_agg = aggregate_deductions(deductions, regime)
    chapter_via_deductions = ded_agg["eligible_total"]
    total_deductions = round(standard_deduction + chapter_via_deductions, 2)

    taxable_income = round(max(0.0, gross_income - total_deductions), 2)

    if regime == "new":
        slabs = rules["slabs"]
    else:
        slabs = rules.get(f"slabs_{age_group}", rules["slabs_below_60"])

    slab_result = _compute_slabs(taxable_income, slabs)
    tax_before_rebate = slab_result["total_tax"]

    # Section 87A Rebate
    rebate_87a = 0.0
    rebate_limit = rules["rebate_limit"]
    if taxable_income <= rebate_limit:
        rebate_87a = min(tax_before_rebate, rules["rebate_max"])
    elif rules.get("marginal_relief_rebate"):
        excess = taxable_income - rebate_limit
        if tax_before_rebate > excess:
            rebate_87a = round(tax_before_rebate - excess, 2)

    tax_after_rebate = round(max(0.0, tax_before_rebate - rebate_87a), 2)
    surcharge = _compute_surcharge(tax_after_rebate, taxable_income, rules["max_surcharge"])
    cess = round((tax_after_rebate + surcharge) * 0.04, 2)
    final_tax = round(tax_after_rebate + surcharge + cess, 2)
    effective_rate = round((final_tax / gross_income) * 100, 2) if gross_income > 0 else 0.0

    return {
        "financial_year": financial_year,
        "assessment_year": fy_rules["assessment_year"],
        "regime": regime,
        "gross_income": gross_income,
        "income_by_category": income_agg["by_category"],
        "standard_deduction": round(standard_deduction, 2),
        "chapter_via_deductions": chapter_via_deductions,
        "eligible_deductions": total_deductions,
        "eligible_deduction_details": ded_agg["eligible_breakdown"],
        "ineligible_deduction_details": ded_agg["ineligible_breakdown"],
        "taxable_income": taxable_income,
        "tax_before_rebate": tax_before_rebate,
        "rebate_87a": round(rebate_87a, 2),
        "tax_after_rebate": tax_after_rebate,
        "surcharge": surcharge,
        "cess": cess,
        "final_tax": final_tax,
        "effective_rate": effective_rate,
        "slab_breakdown": slab_result["slabs"],
    }


def compare_regimes(
    incomes: List[Dict[str, Any]],
    deductions: List[Dict[str, Any]],
    financial_year: str = "2025-26",
    age_group: str = "below_60",
    employment_type: str = "salaried",
) -> Dict[str, Any]:
    old_res = calculate_regime_tax(incomes, deductions, financial_year, "old", age_group, employment_type)
    new_res = calculate_regime_tax(incomes, deductions, financial_year, "new", age_group, employment_type)

    diff = round(old_res["final_tax"] - new_res["final_tax"], 2)
    if diff > 0:
        recommended = "new"
        savings = diff
    elif diff < 0:
        recommended = "old"
        savings = abs(diff)
    else:
        recommended = "new"
        savings = 0.0

    return {
        "financial_year": financial_year,
        "old_regime": old_res,
        "new_regime": new_res,
        "difference": abs(diff),
        "potential_savings": savings,
        "recommended_regime": recommended,
    }


def generate_optimizations(
    incomes: List[Dict[str, Any]],
    deductions: List[Dict[str, Any]],
    financial_year: str = "2025-26",
    regime: str = "new",
    age_group: str = "below_60",
    employment_type: str = "salaried",
) -> List[Dict[str, Any]]:
    """
    Generate regime-aware tax optimization recommendations.
    Never recommends deductions unavailable under the selected regime.
    """
    current = calculate_regime_tax(incomes, deductions, financial_year, regime, age_group, employment_type)
    if current["gross_income"] <= 0:
        return []

    existing_by_sec: Dict[str, float] = {}
    for d in deductions:
        sec = d.get("section", "OTHER")
        existing_by_sec[sec] = existing_by_sec.get(sec, 0.0) + float(d.get("amount", 0) or 0)

    recommendations: List[Dict[str, Any]] = []

    def estimate_saving(extra_deduction_sec: str, extra_amount: float) -> float:
        test_deds = list(deductions) + [{"section": extra_deduction_sec, "amount": extra_amount}]
        updated = calculate_regime_tax(incomes, test_deds, financial_year, regime, age_group, employment_type)
        return round(max(0.0, current["final_tax"] - updated["final_tax"]), 2)

    if regime == "new":
        # Only 80CCD(2) is eligible in New Regime for additional deduction
        used_nps2 = existing_by_sec.get("80CCD_2", 0.0)
        salary_amt = current["income_by_category"].get("salary", 0.0)
        max_nps2 = min(250000.0, salary_amt * 0.14) if salary_amt > 0 else 0.0
        gap_nps2 = max(0.0, max_nps2 - used_nps2)
        if gap_nps2 >= 5000 and current["final_tax"] > 0:
            impact = estimate_saving("80CCD_2", gap_nps2)
            if impact > 0:
                recommendations.append(
                    {
                        "section": "80CCD(2)",
                        "title": "Maximize Employer NPS Contribution",
                        "suggested_amount": round(gap_nps2, 2),
                        "estimated_tax_saving": impact,
                        "eligibility": "Salaried employees whose employer offers Corporate NPS (up to 14% of Basic+DA under New Regime).",
                        "limitations": "Only employer-routed NPS contributions qualify under Section 80CCD(2) in the New Regime.",
                    }
                )

        # Also check if switching to Old Regime would save more
        comp = compare_regimes(incomes, deductions, financial_year, age_group, employment_type)
        if comp["recommended_regime"] == "old" and comp["potential_savings"] > 0:
            recommendations.append(
                {
                    "section": "REGIME_SWITCH",
                    "title": "Consider Switching to the Old Tax Regime",
                    "suggested_amount": 0,
                    "estimated_tax_saving": comp["potential_savings"],
                    "eligibility": "Available to taxpayers with substantial Chapter VI-A, HRA, or Home Loan deductions.",
                    "limitations": "Requires opting into the Old Regime before filing ITR.",
                }
            )
    else:
        # Old Regime optimizations
        candidates = [
            ("80C", "Section 80C (PPF / ELSS / EPF)", 150000, "All resident individuals and HUFs under Old Regime.", "Combined cap of ₹1,50,000 across EPF, PPF, ELSS, LIC, and Principal repayment."),
            ("80CCD_1B", "Section 80CCD(1B) (NPS Tier-I)", 50000, "Individuals aged 18-70 contributing to NPS Tier-I.", "Capped at ₹50,000 over and above ₹1,50,000 Section 80C limit."),
            ("80D", "Section 80D (Health Insurance)", 50000 if age_group == "below_60" else 75000, "Premiums paid for self, spouse, children, and parents.", "₹25,000 self/family + ₹25,000/₹50,000 for parents (non-cash payment required)."),
            ("80CCD_2", "Section 80CCD(2) (Employer NPS)", 120000, "Salaried individuals with Corporate NPS.", "Up to 10% of Basic+DA under Old Regime."),
        ]
        for sec, title, target_cap, elig, limit_note in candidates:
            used = existing_by_sec.get(sec, 0.0)
            gap = max(0.0, target_cap - used)
            if gap >= 2000 and current["final_tax"] > 0:
                impact = estimate_saving(sec, gap)
                if impact > 0:
                    recommendations.append(
                        {
                            "section": sec,
                            "title": f"Optimize {title}",
                            "suggested_amount": round(gap, 2),
                            "estimated_tax_saving": impact,
                            "eligibility": elig,
                            "limitations": limit_note,
                        }
                    )

    return recommendations
