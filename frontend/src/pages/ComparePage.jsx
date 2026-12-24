import React, { useEffect, useState } from "react";
import { Award, CheckCircle2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { apiRequest } from "../utils/api";
import { formatINR } from "../utils/format";

export default function ComparePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const fy = user?.financial_year || "2025-26";
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest(`/tax/summary?fy=${fy}&regime=${user?.preferred_regime || "new"}`).then((res) =>
      setData(res.comparison)
    );
  }, [fy, user?.preferred_regime]);

  if (!data) {
    return (
      <DashboardLayout>
        <div className="fintrix-card rounded-2xl p-8 animate-pulse h-64 bg-slate-100" />
      </DashboardLayout>
    );
  }

  const oldR = data.old_regime;
  const newR = data.new_regime;

  const chartData = [
    { metric: t.dashboard.grossIncome, Old: oldR.gross_income, New: newR.gross_income },
    { metric: t.dashboard.eligibleDeductions, Old: oldR.eligible_deductions, New: newR.eligible_deductions },
    { metric: t.dashboard.taxableIncome, Old: oldR.taxable_income, New: newR.taxable_income },
    { metric: t.dashboard.finalTax, Old: oldR.final_tax, New: newR.final_tax },
  ];

  const rows = [
    [t.dashboard.grossIncome, formatINR(oldR.gross_income), formatINR(newR.gross_income)],
    [t.dashboard.standardDeduction, formatINR(oldR.standard_deduction), formatINR(newR.standard_deduction)],
    [t.dashboard.eligibleDeductions, formatINR(oldR.eligible_deductions), formatINR(newR.eligible_deductions)],
    [t.dashboard.taxableIncome, formatINR(oldR.taxable_income), formatINR(newR.taxable_income)],
    [t.dashboard.taxBeforeRebate, formatINR(oldR.tax_before_rebate), formatINR(newR.tax_before_rebate)],
    [t.dashboard.rebate87a, `- ${formatINR(oldR.rebate_87a)}`, `- ${formatINR(newR.rebate_87a)}`],
    [t.dashboard.surcharge, formatINR(oldR.surcharge), formatINR(newR.surcharge)],
    [t.dashboard.cess, formatINR(oldR.cess), formatINR(newR.cess)],
    [t.dashboard.finalTax, formatINR(oldR.final_tax), formatINR(newR.final_tax)],
    [t.dashboard.effectiveRate, `${oldR.effective_rate}%`, `${newR.effective_rate}%`],
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">{t.nav.compare}</h1>
            <p className="text-sm text-slate-500 mt-0.5">FY {data.financial_year}</p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 text-white px-4 py-2.5 text-sm font-semibold shadow-sm">
            <Award className="w-4 h-4" />
            {t.dashboard.recommended}: {data.recommended_regime.toUpperCase()} — Save {formatINR(data.potential_savings)}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {[
            { key: "old", title: t.dashboard.oldRegime, res: oldR },
            { key: "new", title: t.dashboard.newRegime, res: newR },
          ].map((item) => {
            const isRec = data.recommended_regime === item.key;
            return (
              <div
                key={item.key}
                className={`fintrix-card rounded-2xl p-6 ${
                  isRec ? "border-emerald-500/40 bg-emerald-50/20" : ""
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-display text-lg font-bold text-slate-900">{item.title}</h2>
                  {isRec && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.dashboard.recommended}
                    </span>
                  )}
                </div>
                <p className="font-display text-3xl font-extrabold text-slate-900">
                  {formatINR(item.res.final_tax)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {t.dashboard.effectiveRate}: {item.res.effective_rate}% • {t.dashboard.taxableIncome}:{" "}
                  {formatINR(item.res.taxable_income)}
                </p>
              </div>
            );
          })}
        </div>

        <div className="fintrix-card rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
            {t.dashboard.regimeCompareChart}
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `₹${Math.round(v / 100000)}L`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Legend />
                <Bar dataKey="Old" name={t.dashboard.oldRegime} fill="#0A192F" radius={[6, 6, 0, 0]} />
                <Bar dataKey="New" name={t.dashboard.newRegime} fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="fintrix-card rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="text-left px-6 py-3.5 font-semibold">Metric</th>
                <th className="text-right px-6 py-3.5 font-semibold">{t.dashboard.oldRegime}</th>
                <th className="text-right px-6 py-3.5 font-semibold">{t.dashboard.newRegime}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(([label, o, n], idx) => (
                <tr key={idx} className={idx === rows.length - 2 ? "bg-emerald-50/50 font-bold" : ""}>
                  <td className="px-6 py-3 text-slate-700">{label}</td>
                  <td className="px-6 py-3 text-right text-slate-900">{o}</td>
                  <td className="px-6 py-3 text-right text-slate-900">{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
