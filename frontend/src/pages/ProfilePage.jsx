import React, { useState } from "react";
import { CheckCircle2, FileDown } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { LANGUAGES } from "../i18n/translations";
import { downloadPdfReport } from "../utils/api";

export default function ProfilePage() {
  const { user, updateProfile, updatePreferences } = useAuth();
  const { t, language } = useLanguage();

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || "",
    age_group: user?.age_group || "below_60",
    employment_type: user?.employment_type || "salaried",
  });
  const [reportLang, setReportLang] = useState(language);
  const [saved, setSaved] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    await updateProfile(profileForm);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadPdfReport({
        fy: user?.financial_year || "2025-26",
        lang: reportLang,
        regime: user?.preferred_regime || "new",
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">{t.profile.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.profile.subtitle}</p>
        </div>

        {saved && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {t.profile.savedMsg}
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveProfile} className="fintrix-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">Taxpayer Details</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.auth.fullName}</label>
              <input
                type="text"
                required
                value={profileForm.full_name}
                onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t.auth.ageGroup}</label>
                <select
                  value={profileForm.age_group}
                  onChange={(e) => setProfileForm({ ...profileForm, age_group: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="below_60">{t.auth.ageOptions.below_60}</option>
                  <option value="senior_60_80">{t.auth.ageOptions.senior_60_80}</option>
                  <option value="super_senior_80_plus">{t.auth.ageOptions.super_senior_80_plus}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t.auth.employmentType}</label>
                <select
                  value={profileForm.employment_type}
                  onChange={(e) => setProfileForm({ ...profileForm, employment_type: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="salaried">{t.auth.empOptions.salaried}</option>
                  <option value="self_employed">{t.auth.empOptions.self_employed}</option>
                  <option value="business">{t.auth.empOptions.business}</option>
                  <option value="retired">{t.auth.empOptions.retired}</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
            >
              {t.profile.saveProfile}
            </button>
          </form>

          <div className="fintrix-card rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">{t.profile.exportTitle}</h2>
              <p className="text-sm text-slate-600 mt-1">{t.profile.exportDesc}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t.profile.reportLang}
              </label>
              <select
                value={reportLang}
                onChange={(e) => setReportLang(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.native})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <FileDown className="w-4 h-4" />
              {downloading ? "Generating PDF..." : t.profile.downloadBtn}
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
