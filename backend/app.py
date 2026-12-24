import json
import os
from flask import Flask, Response, g, jsonify, request
from flask_cors import CORS

from ai_assistant import ask_tax_assistant
from auth import (
    create_token,
    hash_password,
    token_required,
    validate_registration,
    verify_password,
)
from config import Config
from db import get_db, init_db
from pdf_report import generate_tax_pdf
from tax_engine import (
    DEDUCTION_CATALOG,
    TAX_RULES_BY_FY,
    calculate_regime_tax,
    compare_regimes,
    generate_optimizations,
)

app = Flask(__name__)
app.config.from_object(Config)

_cors_origins_env = os.environ.get("CORS_ORIGINS", "*").strip()
_cors_origins = (
    "*"
    if _cors_origins_env == "*"
    else [o.strip() for o in _cors_origins_env.split(",") if o.strip()]
)
CORS(
    app,
    resources={r"/*": {"origins": _cors_origins}},
    allow_headers=["Content-Type", "Authorization"],
    methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
)

# Initialize SQLite schema and demo account
init_db()


def _get_user_financial_data(user_id: int, financial_year: str):
    conn = get_db()
    incomes = [
        dict(row)
        for row in conn.execute(
            "SELECT * FROM income_records WHERE user_id = ? AND financial_year = ? ORDER BY created_at DESC",
            (user_id, financial_year),
        ).fetchall()
    ]
    deductions = [
        dict(row)
        for row in conn.execute(
            "SELECT * FROM deductions WHERE user_id = ? AND financial_year = ? ORDER BY created_at DESC",
            (user_id, financial_year),
        ).fetchall()
    ]
    conn.close()
    return incomes, deductions


@app.route("/", methods=["GET"])
def index():
    return jsonify(
        {
            "status": "ok",
            "service": "TAXGUIDE AI API",
            "message": "TAXGUIDE AI Backend is running.",
            "health": "/health",
            "api_health": "/api/health",
        }
    )


@app.route("/health", methods=["GET"])
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify(
        {
            "status": "ok",
            "service": "TAXGUIDE AI API",
            "supported_fys": list(TAX_RULES_BY_FY.keys()),
            "ai_configured": bool(
                Config.GEMINI_API_KEY and Config.GEMINI_API_KEY != "your-gemini-api-key-here"
            ),
        }
    )


# ---------------- AUTH & PROFILE ---------------- #


@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    errors = validate_registration(data)
    if errors:
        return jsonify({"error": errors[0], "errors": errors}), 400

    full_name = data["full_name"].strip()
    email = data["email"].strip().lower()
    password = data["password"]
    age_group = data.get("age_group", "below_60")
    employment_type = data.get("employment_type", "salaried")
    language = data.get("language", "en")

    if age_group not in ("below_60", "senior_60_80", "super_senior_80_plus"):
        age_group = "below_60"
    if employment_type not in ("salaried", "self_employed", "business", "retired"):
        employment_type = "salaried"
    if language not in ("en", "te", "hi"):
        language = "en"

    conn = get_db()
    existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
    if existing:
        conn.close()
        return jsonify({"error": "An account with this email already exists."}), 409

    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO users (full_name, email, password_hash, age_group, employment_type)
        VALUES (?, ?, ?, ?, ?)
        """,
        (full_name, email, hash_password(password), age_group, employment_type),
    )
    user_id = cur.lastrowid
    cur.execute(
        """
        INSERT INTO user_preferences (user_id, language, financial_year, preferred_regime)
        VALUES (?, ?, '2025-26', 'new')
        """,
        (user_id, language),
    )
    conn.commit()

    user = dict(
        conn.execute(
            """
            SELECT u.id, u.full_name, u.email, u.age_group, u.employment_type,
                   p.language, p.financial_year, p.preferred_regime
            FROM users u
            LEFT JOIN user_preferences p ON p.user_id = u.id
            WHERE u.id = ?
            """,
            (user_id,),
        ).fetchone()
    )
    conn.close()

    token = create_token(user_id, email)
    return jsonify({"token": token, "user": user}), 201


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    conn = get_db()
    row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if not row or not verify_password(row["password_hash"], password):
        conn.close()
        return jsonify({"error": "Invalid email or password."}), 401

    user = dict(
        conn.execute(
            """
            SELECT u.id, u.full_name, u.email, u.age_group, u.employment_type,
                   p.language, p.financial_year, p.preferred_regime
            FROM users u
            LEFT JOIN user_preferences p ON p.user_id = u.id
            WHERE u.id = ?
            """,
            (row["id"],),
        ).fetchone()
    )
    conn.close()

    token = create_token(row["id"], email)
    return jsonify({"token": token, "user": user})


@app.route("/api/auth/logout", methods=["POST"])
@token_required
def logout():
    return jsonify({"message": "Logged out successfully."})


@app.route("/api/profile", methods=["GET"])
@token_required
def get_profile():
    return jsonify({"user": g.current_user})


@app.route("/api/profile", methods=["PUT"])
@token_required
def update_profile():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or g.current_user["full_name"]).strip()
    age_group = data.get("age_group", g.current_user["age_group"])
    employment_type = data.get("employment_type", g.current_user["employment_type"])

    if len(full_name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400
    if age_group not in ("below_60", "senior_60_80", "super_senior_80_plus"):
        return jsonify({"error": "Invalid age group."}), 400
    if employment_type not in ("salaried", "self_employed", "business", "retired"):
        return jsonify({"error": "Invalid employment type."}), 400

    conn = get_db()
    conn.execute(
        """
        UPDATE users
        SET full_name = ?, age_group = ?, employment_type = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        """,
        (full_name, age_group, employment_type, g.current_user["id"]),
    )
    conn.commit()
    user = dict(
        conn.execute(
            """
            SELECT u.id, u.full_name, u.email, u.age_group, u.employment_type,
                   p.language, p.financial_year, p.preferred_regime
            FROM users u
            LEFT JOIN user_preferences p ON p.user_id = u.id
            WHERE u.id = ?
            """,
            (g.current_user["id"],),
        ).fetchone()
    )
    conn.close()
    return jsonify({"user": user})


@app.route("/api/preferences", methods=["PUT"])
@token_required
def update_preferences():
    data = request.get_json(silent=True) or {}
    language = data.get("language", g.current_user.get("language", "en"))
    financial_year = data.get("financial_year", g.current_user.get("financial_year", "2025-26"))
    preferred_regime = data.get("preferred_regime", g.current_user.get("preferred_regime", "new"))

    if language not in ("en", "te", "hi"):
        return jsonify({"error": "Unsupported language."}), 400
    if financial_year not in TAX_RULES_BY_FY:
        return jsonify({"error": "Unsupported financial year."}), 400
    if preferred_regime not in ("old", "new"):
        return jsonify({"error": "Invalid tax regime."}), 400

    conn = get_db()
    conn.execute(
        """
        INSERT INTO user_preferences (user_id, language, financial_year, preferred_regime, updated_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(user_id) DO UPDATE SET
            language = excluded.language,
            financial_year = excluded.financial_year,
            preferred_regime = excluded.preferred_regime,
            updated_at = CURRENT_TIMESTAMP
        """,
        (g.current_user["id"], language, financial_year, preferred_regime),
    )
    conn.commit()
    conn.close()
    return jsonify(
        {
            "language": language,
            "financial_year": financial_year,
            "preferred_regime": preferred_regime,
        }
    )


# ---------------- INCOME MANAGEMENT ---------------- #


@app.route("/api/incomes", methods=["GET"])
@token_required
def list_incomes():
    fy = request.args.get("fy") or g.current_user.get("financial_year", "2025-26")
    incomes, _ = _get_user_financial_data(g.current_user["id"], fy)
    return jsonify({"incomes": incomes, "financial_year": fy})


@app.route("/api/incomes", methods=["POST"])
@token_required
def create_income():
    data = request.get_json(silent=True) or {}
    fy = data.get("financial_year") or g.current_user.get("financial_year", "2025-26")
    category = data.get("category", "salary")
    title = (data.get("title") or "").strip()
    frequency = data.get("frequency", "annual")
    notes = (data.get("notes") or "").strip()

    try:
        amount = float(data.get("amount", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Amount must be a valid number."}), 400

    if category not in ("salary", "business", "rental", "capital_gains", "other"):
        return jsonify({"error": "Invalid income category."}), 400
    if not title:
        return jsonify({"error": "Income title is required."}), 400
    if amount < 0:
        return jsonify({"error": "Amount cannot be negative."}), 400
    if frequency not in ("annual", "monthly"):
        return jsonify({"error": "Frequency must be annual or monthly."}), 400

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO income_records (user_id, financial_year, category, title, amount, frequency, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (g.current_user["id"], fy, category, title, amount, frequency, notes),
    )
    new_id = cur.lastrowid
    conn.commit()
    row = dict(conn.execute("SELECT * FROM income_records WHERE id = ?", (new_id,)).fetchone())
    conn.close()
    return jsonify({"income": row}), 201


@app.route("/api/incomes/<int:income_id>", methods=["PUT"])
@token_required
def update_income(income_id: int):
    data = request.get_json(silent=True) or {}
    conn = get_db()
    existing = conn.execute(
        "SELECT * FROM income_records WHERE id = ? AND user_id = ?",
        (income_id, g.current_user["id"]),
    ).fetchone()
    if not existing:
        conn.close()
        return jsonify({"error": "Income record not found."}), 404

    category = data.get("category", existing["category"])
    title = (data.get("title") or existing["title"]).strip()
    frequency = data.get("frequency", existing["frequency"])
    notes = (data.get("notes") if data.get("notes") is not None else existing["notes"]).strip()
    try:
        amount = float(data.get("amount", existing["amount"]))
    except (TypeError, ValueError):
        conn.close()
        return jsonify({"error": "Amount must be numeric."}), 400

    if amount < 0 or not title:
        conn.close()
        return jsonify({"error": "Valid title and non-negative amount required."}), 400

    conn.execute(
        """
        UPDATE income_records
        SET category = ?, title = ?, amount = ?, frequency = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
        """,
        (category, title, amount, frequency, notes, income_id, g.current_user["id"]),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM income_records WHERE id = ?", (income_id,)).fetchone())
    conn.close()
    return jsonify({"income": updated})


@app.route("/api/incomes/<int:income_id>", methods=["DELETE"])
@token_required
def delete_income(income_id: int):
    conn = get_db()
    cur = conn.execute(
        "DELETE FROM income_records WHERE id = ? AND user_id = ?",
        (income_id, g.current_user["id"]),
    )
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        return jsonify({"error": "Income record not found."}), 404
    return jsonify({"deleted": True})


# ---------------- DEDUCTION MANAGEMENT ---------------- #


@app.route("/api/deductions/catalog", methods=["GET"])
def deduction_catalog():
    return jsonify({"catalog": DEDUCTION_CATALOG})


@app.route("/api/deductions", methods=["GET"])
@token_required
def list_deductions():
    fy = request.args.get("fy") or g.current_user.get("financial_year", "2025-26")
    _, deductions = _get_user_financial_data(g.current_user["id"], fy)
    return jsonify({"deductions": deductions, "financial_year": fy})


@app.route("/api/deductions", methods=["POST"])
@token_required
def create_deduction():
    data = request.get_json(silent=True) or {}
    fy = data.get("financial_year") or g.current_user.get("financial_year", "2025-26")
    section = data.get("section", "80C")
    title = (data.get("title") or "").strip()
    notes = (data.get("notes") or "").strip()

    try:
        amount = float(data.get("amount", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Amount must be a valid number."}), 400

    if section not in DEDUCTION_CATALOG:
        return jsonify({"error": "Invalid deduction section."}), 400
    if not title:
        return jsonify({"error": "Deduction title is required."}), 400
    if amount < 0:
        return jsonify({"error": "Amount cannot be negative."}), 400

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO deductions (user_id, financial_year, section, title, amount, notes)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (g.current_user["id"], fy, section, title, amount, notes),
    )
    new_id = cur.lastrowid
    conn.commit()
    row = dict(conn.execute("SELECT * FROM deductions WHERE id = ?", (new_id,)).fetchone())
    conn.close()
    return jsonify({"deduction": row}), 201


@app.route("/api/deductions/<int:deduction_id>", methods=["PUT"])
@token_required
def update_deduction(deduction_id: int):
    data = request.get_json(silent=True) or {}
    conn = get_db()
    existing = conn.execute(
        "SELECT * FROM deductions WHERE id = ? AND user_id = ?",
        (deduction_id, g.current_user["id"]),
    ).fetchone()
    if not existing:
        conn.close()
        return jsonify({"error": "Deduction record not found."}), 404

    section = data.get("section", existing["section"])
    title = (data.get("title") or existing["title"]).strip()
    notes = (data.get("notes") if data.get("notes") is not None else existing["notes"]).strip()
    try:
        amount = float(data.get("amount", existing["amount"]))
    except (TypeError, ValueError):
        conn.close()
        return jsonify({"error": "Amount must be numeric."}), 400

    if amount < 0 or not title or section not in DEDUCTION_CATALOG:
        conn.close()
        return jsonify({"error": "Invalid deduction fields."}), 400

    conn.execute(
        """
        UPDATE deductions
        SET section = ?, title = ?, amount = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
        """,
        (section, title, amount, notes, deduction_id, g.current_user["id"]),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM deductions WHERE id = ?", (deduction_id,)).fetchone())
    conn.close()
    return jsonify({"deduction": updated})


@app.route("/api/deductions/<int:deduction_id>", methods=["DELETE"])
@token_required
def delete_deduction(deduction_id: int):
    conn = get_db()
    cur = conn.execute(
        "DELETE FROM deductions WHERE id = ? AND user_id = ?",
        (deduction_id, g.current_user["id"]),
    )
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        return jsonify({"error": "Deduction record not found."}), 404
    return jsonify({"deleted": True})


# ---------------- TAX ENGINE, COMPARISON & SIMULATOR ---------------- #


@app.route("/api/tax/summary", methods=["GET"])
@token_required
def tax_summary():
    fy = request.args.get("fy") or g.current_user.get("financial_year", "2025-26")
    regime = request.args.get("regime") or g.current_user.get("preferred_regime", "new")
    if fy not in TAX_RULES_BY_FY:
        fy = "2025-26"
    if regime not in ("old", "new"):
        regime = "new"

    incomes, deductions = _get_user_financial_data(g.current_user["id"], fy)
    age_group = g.current_user.get("age_group", "below_60")
    emp_type = g.current_user.get("employment_type", "salaried")

    comparison = compare_regimes(incomes, deductions, fy, age_group, emp_type)
    active_result = comparison["new_regime"] if regime == "new" else comparison["old_regime"]
    optimizations = generate_optimizations(incomes, deductions, fy, regime, age_group, emp_type)

    # Save calculation snapshot
    conn = get_db()
    conn.execute(
        """
        INSERT INTO tax_calculations (
            user_id, financial_year, regime, gross_income, eligible_deductions,
            taxable_income, tax_before_rebate, rebate_87a, surcharge, cess,
            final_tax, effective_rate, breakdown_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            g.current_user["id"],
            fy,
            regime,
            active_result["gross_income"],
            active_result["eligible_deductions"],
            active_result["taxable_income"],
            active_result["tax_before_rebate"],
            active_result["rebate_87a"],
            active_result["surcharge"],
            active_result["cess"],
            active_result["final_tax"],
            active_result["effective_rate"],
            json.dumps(active_result["slab_breakdown"]),
        ),
    )
    conn.commit()
    conn.close()

    # Build monthly income trend (Apr - Mar Indian FY)
    months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"]
    monthly_base = active_result["gross_income"] / 12.0
    monthly_series = [
        {
            "month": m,
            "income": round(monthly_base, 2),
            "estimated_tax": round(active_result["final_tax"] / 12.0, 2),
        }
        for m in months
    ]

    return jsonify(
        {
            "financial_year": fy,
            "active_regime": regime,
            "active_tax": active_result,
            "comparison": comparison,
            "optimizations": optimizations,
            "monthly_series": monthly_series,
            "incomes_count": len(incomes),
            "deductions_count": len(deductions),
        }
    )


@app.route("/api/tax/simulate", methods=["POST"])
@token_required
def simulate_tax():
    data = request.get_json(silent=True) or {}
    fy = data.get("financial_year") or g.current_user.get("financial_year", "2025-26")
    age_group = data.get("age_group") or g.current_user.get("age_group", "below_60")
    emp_type = data.get("employment_type") or g.current_user.get("employment_type", "salaried")

    incomes = data.get("incomes")
    deductions = data.get("deductions")

    if incomes is None or deductions is None:
        db_inc, db_ded = _get_user_financial_data(g.current_user["id"], fy)
        if incomes is None:
            incomes = db_inc
        if deductions is None:
            deductions = db_ded

    comp = compare_regimes(incomes, deductions, fy, age_group, emp_type)
    return jsonify({"comparison": comp})


# ---------------- AI TAX ASSISTANT ---------------- #


@app.route("/api/chat/history", methods=["GET"])
@token_required
def get_chat_history():
    conn = get_db()
    rows = [
        dict(r)
        for r in conn.execute(
            "SELECT id, role, language, message, created_at FROM chat_history WHERE user_id = ? ORDER BY id ASC LIMIT 50",
            (g.current_user["id"],),
        ).fetchall()
    ]
    conn.close()
    return jsonify({"history": rows})


@app.route("/api/chat/history", methods=["DELETE"])
@token_required
def clear_chat_history():
    conn = get_db()
    conn.execute("DELETE FROM chat_history WHERE user_id = ?", (g.current_user["id"],))
    conn.commit()
    conn.close()
    return jsonify({"cleared": True})


@app.route("/api/chat", methods=["POST"])
@token_required
def chat():
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    language = data.get("language") or g.current_user.get("language", "en")
    fy = data.get("financial_year") or g.current_user.get("financial_year", "2025-26")

    if not message:
        return jsonify({"error": "Message cannot be empty."}), 400
    if language not in ("en", "te", "hi"):
        language = "en"

    incomes, deductions = _get_user_financial_data(g.current_user["id"], fy)
    comp = compare_regimes(
        incomes,
        deductions,
        fy,
        g.current_user.get("age_group", "below_60"),
        g.current_user.get("employment_type", "salaried"),
    )

    context_summary = {
        "financial_year": fy,
        "age_group": g.current_user.get("age_group", "below_60"),
        "employment_type": g.current_user.get("employment_type", "salaried"),
        "gross_income": comp["new_regime"]["gross_income"],
        "old_tax": comp["old_regime"]["final_tax"],
        "new_tax": comp["new_regime"]["final_tax"],
        "recommended_regime": comp["recommended_regime"],
        "potential_savings": comp["potential_savings"],
    }

    conn = get_db()
    recent = [
        dict(r)
        for r in conn.execute(
            "SELECT role, message FROM chat_history WHERE user_id = ? ORDER BY id DESC LIMIT 6",
            (g.current_user["id"],),
        ).fetchall()
    ][::-1]

    ai_res = ask_tax_assistant(message, language, context_summary, recent)

    conn.execute(
        "INSERT INTO chat_history (user_id, role, language, message) VALUES (?, 'user', ?, ?)",
        (g.current_user["id"], language, message),
    )
    conn.execute(
        "INSERT INTO chat_history (user_id, role, language, message) VALUES (?, 'assistant', ?, ?)",
        (g.current_user["id"], language, ai_res["reply"]),
    )
    conn.commit()
    conn.close()

    return jsonify(ai_res)


# ---------------- PDF REPORT GENERATION ---------------- #


@app.route("/api/report/pdf", methods=["GET"])
@token_required
def download_pdf():
    fy = request.args.get("fy") or g.current_user.get("financial_year", "2025-26")
    lang = request.args.get("lang") or g.current_user.get("language", "en")
    regime = request.args.get("regime") or g.current_user.get("preferred_regime", "new")

    incomes, deductions = _get_user_financial_data(g.current_user["id"], fy)
    age_group = g.current_user.get("age_group", "below_60")
    emp_type = g.current_user.get("employment_type", "salaried")

    comparison = compare_regimes(incomes, deductions, fy, age_group, emp_type)
    optimizations = generate_optimizations(incomes, deductions, fy, regime, age_group, emp_type)

    pdf_bytes = generate_tax_pdf(
        g.current_user,
        incomes,
        deductions,
        comparison,
        optimizations,
        language=lang,
    )

    filename = f"TAXGUIDE_AI_Report_FY{fy}_{lang}.pdf"
    return Response(
        pdf_bytes,
        mimetype="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_ENV", "production") == "development"
    app.run(host="0.0.0.0", port=port, debug=debug)
