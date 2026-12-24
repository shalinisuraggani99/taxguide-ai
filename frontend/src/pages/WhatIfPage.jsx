import React, { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { apiRequest } from "../utils/api";
import { formatINR } from "../utils/format";

export default function WhatIfPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const fy = user?.financial_year || "2025-26";

  const [incomes, setIncomes] = useState({
    salary: 1450000,
    business: 180000,
    rental: 192000,
    capital_gains: 85000,
    other: 42000,
  });
  const [comp, setComp] = useState(null);

  useEffect(() => {
    const incomeList = Object.entries(incomes).map(([category, amount]) => ({
      category,
      amount,
      frequency: "annual",
    }));
    apiRequest("/tax/simulate", {
      method: "POST",
      body: JSON.stringify({ financial_year: fy, incomes: incomeList }),
    }).then((res) => setComp(res.comparison));
  }, [incomes, fy]);

  const chartData = comp
    ? [
        {
          name: t.dashboard.oldRegime,
          Tax: comp.old_regime.final_tax,
          TakeHome: Math.max(0, comp.old_regime.gross_income - comp.old_regime.final_tax),
        },
        {
          name: t.dashboard.newRegime,
          Tax: comp.new_regime.final_tax,
          TakeHome: Math.max(0, comp.new_regime.gross_income - comp.new_regime.final_tax),
        },
      ]
    : [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">{t.simulator.whatIfTitle}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.simulator.whatIfSubtitle}</p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 fintrix-card rounded-2xl p-6 space-y-4">
            {[
              ["salary", t.income.categories.salary, 5000000, 50000],
              ["business", t.income.categories.business, 2500000, 25000],
              ["rental", t.income.categories.rental, 1200000, 12000],
              ["capital_gains", t.income.categories.capital_gains, 1500000, 25000],
              ["other", t.income.categories.other, 500000, 5000],
            ].map(([key, label, max, step]) => (
              <div key={key}>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-700">{label}</span>
                  <span className="text-slate-900">{formatINR(incomes[key])}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={max}
                  step={step}
                  value={incomes[key]}
                  onChange={(e) => setIncomes({ ...incomes, [key]: Number(e.target.value) })}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 fintrix-card rounded-2xl p-6 space-y-5">
            {comp && (
              <>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">{t.dashboard.grossIncome}</p>
                    <p className="font-display text-xl font-bold text-slate-900 mt-1">
                      {formatINR(comp.new_regime.gross_income)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">{t.dashboard.oldRegime}</p>
                    <p className="font-display text-xl font-bold text-slate-900 mt-1">
                      {formatINR(comp.old_regime.final_tax)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                    <p className="text-xs text-emerald-700">{t.dashboard.newRegime}</p>
                    <p className="font-display text-xl font-bold text-emerald-700 mt-1">
                      {formatINR(comp.new_regime.final_tax)}
                    </p>
                  </div>
                </div>

                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" />
                      <YAxis tickFormatter={(v) => `₹${Math.round(v / 100000)}L`} />
                      <Tooltip formatter={(v) => formatINR(v)} />
                      <Legend />
                      <Bar dataKey="TakeHome" name="Post-Tax Take Home" stackId="a" fill="#10B981" />
                      <Bar dataKey="Tax" name={t.dashboard.estimatedTax} stackId="a" fill="#0A192F" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
