import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { apiRequest } from "../utils/api";
import { formatINR } from "../utils/format";

const EMPTY_FORM = {
  category: "salary",
  title: "",
  amount: "",
  frequency: "annual",
  notes: "",
};

export default function IncomePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const fy = user?.financial_year || "2025-26";

  const [incomes, setIncomes] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest(`/incomes?fy=${fy}`)
      .then((res) => setIncomes(res.incomes || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [fy]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const payload = { ...form, amount: Number(form.amount), financial_year: fy };
      if (editingId) {
        await apiRequest(`/incomes/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        await apiRequest("/incomes", { method: "POST", body: JSON.stringify(payload) });
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      category: item.category,
      title: item.title,
      amount: String(item.amount),
      frequency: item.frequency,
      notes: item.notes || "",
    });
  };

  const handleDelete = async (id) => {
    await apiRequest(`/incomes/${id}`, { method: "DELETE" });
    load();
  };

  const totalAnnual = incomes.reduce(
    (sum, i) => sum + Number(i.amount) * (i.frequency === "monthly" ? 12 : 1),
    0
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">{t.income.title}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{t.income.subtitle}</p>
          </div>
          <div className="rounded-xl bg-slate-900 text-white px-4 py-2.5 text-sm font-semibold">
            {t.dashboard.grossIncome}: <span className="text-emerald-400">{formatINR(totalAnnual)}</span>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-4 fintrix-card rounded-2xl p-6 space-y-4 h-fit">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600" />
              {editingId ? t.income.editIncome : t.income.addIncome}
            </h2>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.income.category}</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {Object.entries(t.income.categories).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.income.sourceTitle}</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Primary Tech Salary"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t.income.amount}</label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t.income.frequency}</label>
                <select
                  value={form.frequency}
                  onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="annual">{t.income.annual}</option>
                  <option value="monthly">{t.income.monthly}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.income.notes}</label>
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
                {t.income.save}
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

          {/* List */}
          <div className="lg:col-span-8 fintrix-card rounded-2xl p-6">
            {loading ? (
              <p className="text-sm text-slate-500">Loading...</p>
            ) : incomes.length === 0 ? (
              <p className="text-sm text-slate-500 py-12 text-center">{t.dashboard.noData}</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {incomes.map((item) => {
                  const annualAmt = Number(item.amount) * (item.frequency === "monthly" ? 12 : 1);
                  return (
                    <div key={item.id} className="py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-1">
                          {t.income.categories[item.category] || item.category}
                        </span>
                        <h3 className="font-semibold text-slate-900 truncate">{item.title}</h3>
                        {item.notes && <p className="text-xs text-slate-500 truncate">{item.notes}</p>}
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-right">
                          <p className="font-display font-bold text-slate-900">{formatINR(annualAmt)}</p>
                          <p className="text-[11px] text-slate-500">
                            {item.frequency === "monthly"
                              ? `${formatINR(item.amount)}/mo`
                              : t.income.annual}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                          aria-label="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="p-2 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                          aria-label="Delete"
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
