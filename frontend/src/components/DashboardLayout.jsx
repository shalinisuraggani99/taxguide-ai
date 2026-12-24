import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bot,
  Calculator,
  FileDown,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptIndianRupee,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCog,
  Wallet,
  X,
} from "lucide-react";
import BrandLogo from "./BrandLogo";
import LanguageSelector from "./LanguageSelector";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { downloadPdfReport } from "../utils/api";

export default function DashboardLayout({ children }) {
  const { user, logout, updatePreferences } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  const navItems = [
    { to: "/dashboard", icon: LayoutDashboard, label: t.nav.dashboard },
    { to: "/incomes", icon: Wallet, label: t.nav.incomes },
    { to: "/deductions", icon: ReceiptIndianRupee, label: t.nav.deductions },
    { to: "/compare", icon: Scale, label: t.nav.compare },
    { to: "/optimizer", icon: Sparkles, label: t.nav.optimizer },
    { to: "/simulator", icon: SlidersHorizontal, label: t.nav.simulator },
    { to: "/what-if", icon: Calculator, label: t.nav.whatIf },
    { to: "/assistant", icon: Bot, label: t.nav.assistant },
    { to: "/profile", icon: UserCog, label: t.nav.profile },
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const handlePdf = async () => {
    setPdfBusy(true);
    try {
      await downloadPdfReport({
        fy: user?.financial_year || "2025-26",
        lang: language,
        regime: user?.preferred_regime || "new",
      });
    } finally {
      setPdfBusy(false);
    }
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#071120] text-slate-200">
      <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
        <Link to="/" onClick={() => setMobileOpen(false)}>
          <BrandLogo variant="sidebar" darkBg />
        </Link>
        <button
          type="button"
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
          onClick={() => setMobileOpen(false)}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/30"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/70"
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80 space-y-3">
        <div className="px-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{user?.full_name}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          {t.nav.logout}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <select
                value={user?.financial_year || "2025-26"}
                onChange={(e) => updatePreferences({ financial_year: e.target.value })}
                aria-label={t.dashboard.fyLabel}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              >
                <option value="2024-25">FY 2024-25</option>
                <option value="2025-26">FY 2025-26</option>
                <option value="2026-27">FY 2026-27</option>
              </select>

              <div className="hidden sm:inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
                {["new", "old"].map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => updatePreferences({ preferred_regime: reg })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      (user?.preferred_regime || "new") === reg
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {reg === "new" ? t.dashboard.newRegime : t.dashboard.oldRegime}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:block">
              <LanguageSelector />
            </div>
            <button
              type="button"
              onClick={handlePdf}
              disabled={pdfBusy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-60"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{pdfBusy ? "..." : t.dashboard.downloadPdf}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
