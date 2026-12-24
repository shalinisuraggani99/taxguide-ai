import os
import sqlite3
from werkzeug.security import generate_password_hash
from config import Config


def get_db():
    db_dir = os.path.dirname(os.path.abspath(Config.DATABASE_PATH))
    if db_dir:
        os.makedirs(db_dir, exist_ok=True)
    conn = sqlite3.connect(Config.DATABASE_PATH, timeout=30.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


def init_db():
    conn = get_db()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            age_group TEXT NOT NULL DEFAULT 'below_60' CHECK(age_group IN ('below_60', 'senior_60_80', 'super_senior_80_plus')),
            employment_type TEXT NOT NULL DEFAULT 'salaried' CHECK(employment_type IN ('salaried', 'self_employed', 'business', 'retired')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS user_preferences (
            user_id INTEGER PRIMARY KEY,
            language TEXT NOT NULL DEFAULT 'en' CHECK(language IN ('en', 'te', 'hi')),
            financial_year TEXT NOT NULL DEFAULT '2025-26' CHECK(financial_year IN ('2024-25', '2025-26', '2026-27')),
            preferred_regime TEXT NOT NULL DEFAULT 'new' CHECK(preferred_regime IN ('new', 'old')),
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS income_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            financial_year TEXT NOT NULL DEFAULT '2025-26',
            category TEXT NOT NULL CHECK(category IN ('salary', 'business', 'rental', 'capital_gains', 'other')),
            title TEXT NOT NULL,
            amount REAL NOT NULL CHECK(amount >= 0),
            frequency TEXT NOT NULL DEFAULT 'annual' CHECK(frequency IN ('annual', 'monthly')),
            notes TEXT DEFAULT '',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS deductions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            financial_year TEXT NOT NULL DEFAULT '2025-26',
            section TEXT NOT NULL,
            title TEXT NOT NULL,
            amount REAL NOT NULL CHECK(amount >= 0),
            notes TEXT DEFAULT '',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS tax_calculations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            financial_year TEXT NOT NULL,
            regime TEXT NOT NULL CHECK(regime IN ('old', 'new')),
            gross_income REAL NOT NULL,
            eligible_deductions REAL NOT NULL,
            taxable_income REAL NOT NULL,
            tax_before_rebate REAL NOT NULL,
            rebate_87a REAL NOT NULL,
            surcharge REAL NOT NULL,
            cess REAL NOT NULL,
            final_tax REAL NOT NULL,
            effective_rate REAL NOT NULL,
            breakdown_json TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS chat_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
            language TEXT NOT NULL DEFAULT 'en',
            message TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        """
    )

    # Seed realistic synthetic demonstration user if not present (race-safe across workers)
    demo_email = "demo@taxguide.ai"
    existing = cur.execute("SELECT id FROM users WHERE email = ?", (demo_email,)).fetchone()
    if not existing:
        try:
            cur.execute(
                """
                INSERT INTO users (full_name, email, password_hash, age_group, employment_type)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    "Aarav Sharma (Demo)",
                    demo_email,
                    generate_password_hash("Demo@2026"),
                    "below_60",
                    "salaried",
                ),
            )
            demo_id = cur.lastrowid
            cur.execute(
                """
                INSERT INTO user_preferences (user_id, language, financial_year, preferred_regime)
                VALUES (?, 'en', '2025-26', 'new')
                """,
                (demo_id,),
            )

            demo_incomes = [
                (demo_id, "2025-26", "salary", "Primary Tech Salary (Annual CTC)", 1450000, "annual", "Includes basic, HRA, and special allowance"),
                (demo_id, "2025-26", "business", "Weekend Advisory & Consulting", 180000, "annual", "Independent consulting retainer"),
                (demo_id, "2025-26", "rental", "Residential Flat Rental Income", 192000, "annual", "16,000/month apartment rent"),
                (demo_id, "2025-26", "capital_gains", "Equity Mutual Fund Gains", 85000, "annual", "Long-term & short-term realized gains"),
                (demo_id, "2025-26", "other", "Savings & Fixed Deposit Interest", 42000, "annual", "Bank FD and savings interest"),
            ]
            cur.executemany(
                """
                INSERT INTO income_records (user_id, financial_year, category, title, amount, frequency, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                demo_incomes,
            )

            demo_deductions = [
                (demo_id, "2025-26", "80C", "PPF, ELSS & EPF Contributions", 150000, "Maxed out Section 80C limit"),
                (demo_id, "2025-26", "80CCD_1B", "NPS Tier-I Self Contribution", 50000, "Additional retirement tax benefit"),
                (demo_id, "2025-26", "80CCD_2", "Employer NPS Contribution", 65000, "Eligible under both Old and New Regimes"),
                (demo_id, "2025-26", "80D", "Family & Parents Health Insurance", 45000, "Self/Family + Senior Parents cover"),
                (demo_id, "2025-26", "24B", "Home Loan Interest (Self-Occupied)", 160000, "Housing loan interest deduction"),
            ]
            cur.executemany(
                """
                INSERT INTO deductions (user_id, financial_year, section, title, amount, notes)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                demo_deductions,
            )
            conn.commit()
        except sqlite3.IntegrityError:
            conn.rollback()
    else:
        conn.commit()

    conn.close()
