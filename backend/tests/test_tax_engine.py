import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from tax_engine import calculate_regime_tax, compare_regimes, generate_optimizations
from pdf_report import generate_tax_pdf


def test_fy2526_new_regime_zero_tax_up_to_12_75_lakh_salaried():
    # Salaried with 12,75,000 gross -> 75,000 std ded -> 12,00,000 taxable -> 87A rebate -> 0 tax
    incomes = [{"category": "salary", "amount": 1275000, "frequency": "annual"}]
    res = calculate_regime_tax(incomes, [], financial_year="2025-26", regime="new", employment_type="salaried")
    assert res["standard_deduction"] == 75000
    assert res["taxable_income"] == 1200000
    assert res["final_tax"] == 0.0


def test_fy2526_old_regime_respects_80c_cap():
    incomes = [{"category": "salary", "amount": 1500000, "frequency": "annual"}]
    deductions = [{"section": "80C", "amount": 250000}]
    old_res = calculate_regime_tax(incomes, deductions, financial_year="2025-26", regime="old", employment_type="salaried")
    new_res = calculate_regime_tax(incomes, deductions, financial_year="2025-26", regime="new", employment_type="salaried")
    assert old_res["chapter_via_deductions"] == 150000
    assert new_res["chapter_via_deductions"] == 0


def test_optimizer_never_recommends_old_only_under_new_regime():
    incomes = [{"category": "salary", "amount": 2200000, "frequency": "annual"}]
    opts = generate_optimizations(incomes, [], financial_year="2025-26", regime="new", employment_type="salaried")
    sections = [o["section"] for o in opts]
    assert "80C" not in sections
    assert "80D" not in sections


def test_pdf_generation_multilingual():
    incomes = [{"category": "salary", "title": "Salary", "amount": 1500000, "frequency": "annual"}]
    deductions = [{"section": "80C", "title": "PPF", "amount": 150000}]
    comp = compare_regimes(incomes, deductions, "2025-26")
    opts = generate_optimizations(incomes, deductions, "2025-26", "old")
    user = {"full_name": "Test User", "email": "test@example.com"}

    for lang in ("en", "te", "hi"):
        pdf_bytes = generate_tax_pdf(user, incomes, deductions, comp, opts, language=lang)
        assert pdf_bytes.startswith(b"%PDF")
        assert len(pdf_bytes) > 1500
