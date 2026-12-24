import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Award,
  IndianRupee,
  Percent,
  PiggyBank,
  TrendingDown,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { apiRequest } from "../utils/api";
import { formatINR } from "../utils/format";

const PIE_COLORS = ["#059669", "#0EA5E9", "#6366F1", "#F59E0B", "#64748B"];

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const fy = user?.financial_year || "2025-26";
    const regime = user?.preferred_regime || "new";
    apiRequest(`/tax/summary?fy=${fy}&regime=${regime}`)
      .then((res) => setSummary(res))
      .finally(() => setLoading(false));
  }, [user?.financial_year, user?.preferred_regime]);

  if (loading || !summary) {
    return (
      <DashboardLayout>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="fintrix-card rounded-2xl p-6 h-32 animate-pulse bg-slate-100" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  const active = summary.active_tax;
  const comp = summary.comparison;

  const incomePieData = Object.entries(active.income_by_category || {})
    .filter(([, val]) => val > 0)
    .map(([key, val]) => ({
      name: t.income.categories[key] || key,
      value: val,
    }));

  const regimeBarData = [
    {
      name: t.dashboard.oldRegime,
      tax: comp.old_regime.final_tax,
      deductions: comp.old_regime.eligible_deductions,
    },
    {
      name: t.dashboard.newRegime,
      tax: comp.new_regime.final_tax,
      deductions: comp.new_regime.eligible_deductions,
    },
  ];

  const savingsDonutData = [
    { name: "Net Post-Tax Income", value: Math.max(0, active.gross_income - active.final_tax) },
    { name: t.dashboard.estimatedTax, value: active.final_tax },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {t.dashboard.welcome}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              FY {summary.financial_year} • {t.dashboard.regimeLabel}:{" "}
              <span className="font-semibold text-emerald-700 uppercase">{summary.active_regime}</span>
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-semibold text-emerald-800">
            <Award className="w-4 h-4 text-emerald-600" />
            {t.dashboard.recommended}: {comp.recommended_regime.toUpperCase()} ({formatINR(comp.potential_savings)} saved)
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="fintrix-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {t.dashboard.grossIncome}
              </span>
              <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-2xl font-bold text-slate-900 mt-3">
              {formatINR(active.gross_income)}
            </p>
            <Link to="/incomes" className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 mt-2 hover:underline">
              {summary.incomes_count} sources <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="fintrix-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {t.dashboard.estimatedTax}
              </span>
              <div className="w-9 h-9 rounded-xl bg-sky-50 flex items-center justify-center text-sky-600">
                <TrendingDown className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-2xl font-bold text-slate-900 mt-3">
              {formatINR(active.final_tax)}
            </p>
            <p className="text-xs text-slate-500 mt-2">
              {t.dashboard.taxableIncome}: {formatINR(active.taxable_income)}
            </p>
          </div>

          <div className="fintrix-card rounded-2xl p-5 border-emerald-500/25 bg-emerald-50/20">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
                {t.dashboard.potentialSavings}
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                <PiggyBank className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-2xl font-bold text-emerald-700 mt-3">
              {formatINR(comp.potential_savings)}
            </p>
            <Link to="/compare" className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 mt-2 hover:underline">
              {t.nav.compare} <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="fintrix-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {t.dashboard.effectiveRate}
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                <Percent className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-2xl font-bold text-slate-900 mt-3">
              {active.effective_rate}%
            </p>
            <p className="text-xs text-slate-500 mt-2">
              {t.dashboard.eligibleDeductions}: {formatINR(active.eligible_deductions)}
            </p>
          </div>
        </div>

        {/* Charts Row 1: Income Distribution Donut + Old vs New Bar Chart */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="fintrix-card rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
              {t.dashboard.incomeDist}
            </h2>
            {incomePieData.length === 0 ? (
              <p className="text-sm text-slate-500 py-16 text-center">{t.dashboard.noData}</p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={incomePieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={96}
                      paddingAngle={3}
                    >
                      {incomePieData.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatINR(val)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="fintrix-card rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
              {t.dashboard.regimeCompareChart}
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regimeBarData} margin={{ top: 10, right: 16, left: 8, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                  <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11, fill: "#64748B" }} />
                  <Tooltip formatter={(val) => formatINR(val)} />
                  <Legend />
                  <Bar dataKey="tax" name={t.dashboard.estimatedTax} fill="#0A192F" radius={[8, 8, 0, 0]} barSize={42} />
                  <Bar dataKey="deductions" name={t.dashboard.eligibleDeductions} fill="#10B981" radius={[8, 8, 0, 0]} barSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Charts Row 2: Monthly Income Trend + Deduction Progress & Take-Home */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="fintrix-card rounded-2xl p-6 lg:col-span-2">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
              {t.dashboard.monthlyTrend}
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={summary.monthly_series} margin={{ top: 10, right: 16, left: 8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748B" }} />
                  <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11, fill: "#64748B" }} />
                  <Tooltip formatter={(val) => formatINR(val)} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="income"
                    name="Monthly Income"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fill="url(#incGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="estimated_tax"
                    name="Monthly Tax"
                    stroke="#0284C7"
                    strokeWidth={2}
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="fintrix-card rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
                {t.dashboard.savingsChart}
              </h2>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={savingsDonutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={68}
                    >
                      <Cell fill="#10B981" />
                      <Cell fill="#0A192F" />
                    </Pie>
                    <Tooltip formatter={(val) => formatINR(val)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">{t.dashboard.standardDeduction}</span>
                <span className="font-semibold text-slate-900">{formatINR(active.standard_deduction)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{t.dashboard.rebate87a}</span>
                <span className="font-semibold text-emerald-700">- {formatINR(active.rebate_87a)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{t.dashboard.cess}</span>
                <span className="font-semibold text-slate-900">{formatINR(active.cess)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Deduction Utilization & Tax Computation Summary */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="fintrix-card rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
              {t.dashboard.deductionProgress}
            </h2>
            {active.eligible_deduction_details.length === 0 ? (
              <p className="text-sm text-slate-500">
                No Chapter VI-A deductions currently active under {summary.active_regime.toUpperCase()} Regime.
              </p>
            ) : (
              <div className="space-y-4">
                {active.eligible_deduction_details.map((d) => {
                  const pct = d.limit ? Math.min(100, Math.round((d.eligible / d.limit) * 100)) : 100;
                  return (
                    <div key={d.section}>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-slate-700">{d.section}</span>
                        <span className="text-slate-900">
                          {formatINR(d.eligible)} {d.limit ? `/ ${formatINR(d.limit)}` : ""}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="fintrix-card rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
              {t.dashboard.taxSummaryCard}
            </h2>
            <div className="divide-y divide-slate-100 text-sm">
              {[
                [t.dashboard.grossIncome, formatINR(active.gross_income)],
                [t.dashboard.eligibleDeductions, `- ${formatINR(active.eligible_deductions)}`],
                [t.dashboard.taxableIncome, formatINR(active.taxable_income)],
                [t.dashboard.taxBeforeRebate, formatINR(active.tax_before_rebate)],
                [t.dashboard.rebate87a, `- ${formatINR(active.rebate_87a)}`],
                [t.dashboard.surcharge, formatINR(active.surcharge)],
                [t.dashboard.cess, formatINR(active.cess)],
              ].map(([label, val], idx) => (
                <div key={idx} className="py-2.5 flex justify-between">
                  <span className="text-slate-600">{label}</span>
                  <span className="font-semibold text-slate-900">{val}</span>
                </div>
              ))}
              <div className="pt-3 flex justify-between text-base font-bold text-emerald-700">
                <span>{t.dashboard.finalTax}</span>
                <span>{formatINR(active.final_tax)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
