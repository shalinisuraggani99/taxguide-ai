import React from "react";
import { Globe } from "lucide-react";
import { LANGUAGES } from "../i18n/translations";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";

export default function LanguageSelector({ dark = false }) {
  const { language, setLanguage } = useLanguage();
  const { user, updatePreferences } = useAuth();

  const handleChange = async (code) => {
    setLanguage(code);
    if (user) {
      try {
        await updatePreferences({ language: code });
      } catch {
        // non-blocking
      }
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-xl p-1 border ${
        dark
          ? "bg-slate-900/70 border-slate-700/80 text-slate-200"
          : "bg-slate-100 border-slate-200 text-slate-700"
      }`}
      role="group"
      aria-label="Language selector"
    >
      <Globe className={`w-3.5 h-3.5 ml-1.5 mr-0.5 ${dark ? "text-emerald-400" : "text-emerald-600"}`} />
      {LANGUAGES.map((lang) => {
        const active = language === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => handleChange(lang.code)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              active
                ? "bg-emerald-600 text-white shadow-sm"
                : dark
                ? "text-slate-300 hover:text-white hover:bg-slate-800"
                : "text-slate-600 hover:text-slate-900 hover:bg-white"
            }`}
          >
            {lang.native}
          </button>
        );
      })}
    </div>
  );
}
