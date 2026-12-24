import React, { useEffect, useState } from "react";
import { CheckCircle2, ShieldAlert, Sparkles } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { apiRequest } from "../utils/api";
import { formatINR } from "../utils/format";

export default function OptimizerPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const fy = user?.financial_year || "2025-26";
  const regime = user?.preferred_regime || "new";
  const [opts, setOpts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/tax/summary?fy=${fy}&regime=${regime}`)
      .then((res) => setOpts(res.optimizations || []))
      .finally(() => setLoading(false));
  }, [fy, regime]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">{t.optimizer.title}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{t.optimizer.subtitle}</p>
          </div>
          <span className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">
            {t.dashboard.regimeLabel}: {regime.toUpperCase()} • FY {fy}
          </span>
        </div>

        {loading ? (
          <div className="fintrix-card rounded-2xl p-8 h-40 animate-pulse bg-slate-100" />
        ) : opts.length === 0 ? (
          <div className="fintrix-card rounded-2xl p-10 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <p className="text-slate-700 font-medium">{t.optimizer.noOpts}</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {opts.map((opt, idx) => (
              <div key={idx} className="fintrix-card rounded-2xl p-6 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                      {opt.section}
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700">
                      <Sparkles className="w-4 h-4" />
                      {t.optimizer.estSaving}: {formatINR(opt.estimated_tax_saving)}
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-900">{opt.title}</h2>
                  {opt.suggested_amount > 0 && (
                    <p className="text-xs font-semibold text-sky-700 mt-1">
                      {t.optimizer.suggestedAdd}: {formatINR(opt.suggested_amount)}
                    </p>
                  )}
                </div>

                <div className="space-y-2 text-xs text-slate-600 pt-3 border-t border-slate-100">
                  <p>
                    <strong className="text-slate-800">{t.optimizer.eligibility}:</strong> {opt.eligibility}
                  </p>
                  <p className="flex items-start gap-1.5 text-amber-800 bg-amber-50/70 rounded-lg p-2.5">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      <strong>{t.optimizer.limitations}:</strong> {opt.limitations}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
