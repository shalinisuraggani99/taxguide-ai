# TAXGUIDE AI

**Your Intelligent Partner in Tax Planning.**

TAXGUIDE AI is an AI-powered Indian Income Tax planning, optimization, and regime-comparison platform built with React, Vite, Tailwind CSS, Recharts, Flask, SQLite, ReportLab, and Gemini API.

## Key Features

- **Fintrix-Inspired FinTech Experience**: Custom TAXGUIDE AI shield-and-growth branding, executive visual hierarchy, and interactive charts.
- **Verified Indian Tax Calculation Engine**: Configurable for **FY 2024-25**, **FY 2025-26**, and **FY 2026-27** with Old & New Regimes, age groups, standard deductions, Section 87A rebate (with marginal relief), surcharge, and 4% Health & Education Cess.
- **Multilingual UI & PDF Reports**: Instant switching across **English**, **Telugu (తెలుగు)**, and **Hindi (हिन्दी)** with ReportLab PDF export.
- **Income & Deduction Management**: Full SQLite-backed CRUD with automatic section caps and regime eligibility enforcement.
- **AI Tax Optimization & Gemini Assistant**: Regime-valid savings recommendations and context-aware multilingual chat (with graceful offline fallback if `GEMINI_API_KEY` is unset).
- **Interactive Simulators**: Real-time Deduction Savings Simulator and What-If Income Calculator.

## Quick Start

### 1. Backend (Flask + SQLite)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env
python app.py
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

### Demo Account
- **Email**: `demo@taxguide.ai`
- **Password**: `Demo@2026`
