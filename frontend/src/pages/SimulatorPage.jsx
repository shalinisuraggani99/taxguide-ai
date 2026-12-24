import React, { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { apiRequest } from "../utils/api";
import { formatINR } from "../utils/format";

const SLIDER_CONFIG = [
  { key: "80C", label: "Section 80C (PPF / ELSS / EPF)", max: 150000, step: 5000 },
  { key: "80CCD_1B", label: "Section 80CCD(1B) (Self NPS)", max: 50000, step: 5000 },
  { key: "80CCD_2", label: "Section 80CCD(2) (Employer NPS - Both Regimes)", max: 200000, step: 5000 },
  { key: "80D", label: "Section 80D (Health Insurance)", max: 75000, step: 5000 },
  { key: "24B", label: "Section 24(b) (Home Loan Interest)", max: 200000, step: 10000 },
];

export default function SimulatorPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const fy = user?.financial_year || "2025-26";

  const [values, setValues] = useState({
    "80C": 150000,
    "80CCD_1B": 50000,
    "80CCD_2": 65000,
    "80D": 45000,
    "24B": 160000,
  });
  const [comp, setComp] = useState(null);

  useEffect(() => {
    const deductions = Object.entries(values).map(([section, amount]) => ({ section, amount }));
    apiRequest("/tax/simulate", {
      method: "POST",
      body: JSON.stringify({ financial_year: fy, deductions }),
    }).then((res) => setComp(res.comparison));
  }, [values, fy]);

  const chartData = comp
    ? [
        { name: t.dashboard.oldRegime, tax: comp.old_regime.final_tax, fill: "#0A192F" },
        { name: t.dashboard.newRegime, tax: comp.new_regime.final_tax, fill: "#10B981" },
      ]
    : [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">{t.simulator.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.simulator.subtitle}</p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 fintrix-card rounded-2xl p-6 space-y-5">
            {SLIDER_CONFIG.map((sl) => (
              <div key={sl.key}>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-700">{sl.label}</span>
                  <span className="text-emerald-700">{formatINR(values[sl.key])}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={sl.max}
                  step={sl.step}
                  value={values[sl.key]}
                  onChange={(e) => setValues({ ...values, [sl.key]: Number(e.target.value) })}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div className="lg:col-span-6 fintrix-card rounded-2xl p-6 space-y-5">
            {comp && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">{t.dashboard.oldRegime}</p>
                    <p className="font-display text-2xl font-bold text-slate-900 mt-1">
                      {formatINR(comp.old_regime.final_tax)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                    <p className="text-xs text-emerald-700">{t.dashboard.newRegime}</p>
                    <p className="font-display text-2xl font-bold text-emerald-700 mt-1">
                      {formatINR(comp.new_regime.final_tax)}
                    </p>
                  </div>
                </div>

                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" />
                      <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                      <Tooltip formatter={(v) => formatINR(v)} />
                      <Bar dataKey="tax" radius={[8, 8, 0, 0]} barSize={56}>
                        {chartData.map((c, idx) => (
                          <Cell key={idx} fill={c.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="rounded-xl bg-slate-900 text-white px-4 py-3 flex items-center justify-between text-sm font-semibold">
                  <span>{t.dashboard.recommended}: {comp.recommended_regime.toUpperCase()}</span>
                  <span className="text-emerald-400">Save {formatINR(comp.potential_savings)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
