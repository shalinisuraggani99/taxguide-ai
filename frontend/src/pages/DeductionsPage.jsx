import React, { useEffect, useState } from "react";
import { Info, Pencil, Plus, Trash2 } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { apiRequest } from "../utils/api";
import { formatINR } from "../utils/format";

const EMPTY_FORM = {
  section: "80C",
  title: "",
  amount: "",
  notes: "",
};

export default function DeductionsPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const fy = user?.financial_year || "2025-26";

  const [deductions, setDeductions] = useState([]);
  const [catalog, setCatalog] = useState({});
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const load = () => {
    apiRequest(`/deductions?fy=${fy}`).then((res) => setDeductions(res.deductions || []));
  };

  useEffect(() => {
    apiRequest("/deductions/catalog").then((res) => setCatalog(res.catalog || {}));
  }, []);

  useEffect(() => {
    load();
  }, [fy]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const payload = { ...form, amount: Number(form.amount), financial_year: fy };
      if (editingId) {
        await apiRequest(`/deductions/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        await apiRequest("/deductions", { method: "POST", body: JSON.stringify(payload) });
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const selectedMeta = catalog[form.section];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">{t.deduction.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.deduction.subtitle}</p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleSubmit} className="lg:col-span-5 fintrix-card rounded-2xl p-6 space-y-4 h-fit">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600" />
              {editingId ? t.deduction.editDeduction : t.deduction.addDeduction}
            </h2>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.deduction.section}</label>
              <select
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {Object.entries(catalog).map(([sec, meta]) => (
                  <option key={sec} value={sec}>
                    {meta.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedMeta && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      selectedMeta.new_regime_allowed
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {selectedMeta.new_regime_allowed ? t.deduction.allowedBoth : t.deduction.allowedOldOnly}
                  </span>
                  <span className="font-semibold text-slate-700">
                    {t.deduction.maxLimit}:{" "}
                    {selectedMeta.max_limit ? formatINR(selectedMeta.max_limit) : t.deduction.noCap}
                  </span>
                </div>
                <p className="text-slate-600 flex items-start gap-1.5 pt-1">
                  <Info className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                  {selectedMeta.description}
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.deduction.itemTitle}</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. PPF & ELSS Mutual Funds"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.deduction.amount}</label>
              <input
                type="number"
                required
                min={0}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.deduction.notes}</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer"
              >
                {t.deduction.save}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_FORM);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  {t.income.cancel}
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 fintrix-card rounded-2xl p-6">
            {deductions.length === 0 ? (
              <p className="text-sm text-slate-500 py-12 text-center">No deductions added for FY {fy}.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {deductions.map((d) => {
                  const meta = catalog[d.section];
                  return (
                    <div key={d.id} className="py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-900 text-white">
                            {d.section}
                          </span>
                          {meta && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                meta.new_regime_allowed
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {meta.new_regime_allowed ? t.deduction.allowedBoth : t.deduction.allowedOldOnly}
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-slate-900 truncate">{d.title}</h3>
                        {d.notes && <p className="text-xs text-slate-500 truncate">{d.notes}</p>}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-display font-bold text-slate-900">{formatINR(d.amount)}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(d.id);
                            setForm({
                              section: d.section,
                              title: d.title,
                              amount: String(d.amount),
                              notes: d.notes || "",
                            });
                          }}
                          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => apiRequest(`/deductions/${d.id}`, { method: "DELETE" }).then(load)}
                          className="p-2 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
