import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  FileText,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";
import BrandLogo from "../components/BrandLogo";
import LanguageSelector from "../components/LanguageSelector";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { formatINR } from "../utils/format";

const FEATURE_ICONS = [
  ShieldCheck,
  Sparkles,
  Bot,
  SlidersHorizontal,
  BarChart3,
  FileText,
];

const SAMPLE_TESTIMONIALS = [
  {
    name: "Rohan Kulkarni",
    role: "Senior Software Engineer, Bengaluru",
    quote:
      "Switching between Old and New Regimes used to confuse me every March. TAXGUIDE AI showed me I save ₹46,800 with Corporate NPS under the New Regime.",
  },
  {
    name: "Ananya Reddy",
    role: "Independent Product Consultant, Hyderabad",
    quote:
      "Having complete Telugu explanations alongside exact Section 80C and 80D limits made planning my family's taxes effortless.",
  },
  {
    name: "Vikramaditya Joshi",
    role: "Chartered Financial Analyst, Pune",
    quote:
      "The What-If Calculator and instant PDF export give crystal-clear visibility into slab-by-slab tax liability.",
  },
];

export default function HomePage() {
  const { t } = useLanguage();
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [previewIncome, setPreviewIncome] = useState(1600000);
  const [demoLoading, setDemoLoading] = useState(false);

  // Quick interactive homepage preview calculation (FY 2025-26)
  const calcPreview = (gross) => {
    const newTaxable = Math.max(0, gross - 75000);
    const oldTaxable = Math.max(0, gross - 50000 - 200000); // assumes 2L typical 80C+80D

    // FY 25-26 New Regime slabs
    const newSlabs = [
      [400000, 0],
      [800000, 0.05],
      [1200000, 0.1],
      [1600000, 0.15],
      [2000000, 0.2],
      [2400000, 0.25],
      [Infinity, 0.3],
    ];
    let newTax = 0;
    let prev = 0;
    for (const [lim, rate] of newSlabs) {
      if (newTaxable <= prev) break;
      newTax += (Math.min(newTaxable, lim) - prev) * rate;
      prev = lim;
    }
    if (newTaxable <= 1200000) newTax = 0;
    newTax = Math.round(newTax * 1.04);

    const oldSlabs = [
      [250000, 0],
      [500000, 0.05],
      [1000000, 0.2],
      [Infinity, 0.3],
    ];
    let oldTax = 0;
    prev = 0;
    for (const [lim, rate] of oldSlabs) {
      if (oldTaxable <= prev) break;
      oldTax += (Math.min(oldTaxable, lim) - prev) * rate;
      prev = lim;
    }
    if (oldTaxable <= 500000) oldTax = 0;
    oldTax = Math.round(oldTax * 1.04);

    return {
      newTax,
      oldTax,
      savings: Math.abs(oldTax - newTax),
      recommended: newTax <= oldTax ? "New Regime" : "Old Regime",
    };
  };

  const preview = calcPreview(previewIncome);
  const previewChartData = [
    { name: "Old Regime", tax: preview.oldTax, fill: "#64748B" },
    { name: "New Regime", tax: preview.newTax, fill: "#10B981" },
  ];

  const handleDemoStart = async () => {
    setDemoLoading(true);
    try {
      await login("demo@taxguide.ai", "Demo@2026");
      navigate("/dashboard");
    } catch {
      navigate("/auth");
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 bg-[#071120]/95 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandLogo variant="navbar" darkBg />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-emerald-400 transition-colors">
              {t.nav.features}
            </a>
            <a href="#comparison" className="hover:text-emerald-400 transition-colors">
              {t.nav.comparison}
            </a>
            <a href="#how-it-works" className="hover:text-emerald-400 transition-colors">
              {t.nav.howItWorks}
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block">
              <LanguageSelector dark />
            </div>
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shadow-sm transition-all"
              >
                {t.nav.dashboard}
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="hidden sm:inline-flex px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-slate-800/70 transition-colors"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shadow-sm transition-all"
                >
                  {t.nav.getStarted}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="fintrix-hero-bg text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-7 space-y-7"
            >
              {/* Large Prominent Hero Logo */}
              <div className="inline-block p-3.5 rounded-2xl bg-slate-900/60 border border-slate-700/70 shadow-xl">
                <BrandLogo variant="hero" darkBg />
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight leading-[1.12] text-white">
                {t.hero.headline}
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                {t.hero.subtext}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to={user ? "/dashboard" : "/auth?mode=register"}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-base shadow-lg shadow-emerald-950/50 transition-all"
                >
                  {t.hero.ctaPrimary}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-100 font-semibold text-base transition-all"
                >
                  {t.hero.ctaSecondary}
                </a>
                {!user && (
                  <button
                    type="button"
                    onClick={handleDemoStart}
                    disabled={demoLoading}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 font-semibold text-sm transition-all cursor-pointer"
                  >
                    <TrendingUp className="w-4 h-4" />
                    {demoLoading ? "Loading..." : t.hero.demoBtn}
                  </button>
                )}
              </div>

              <div className="sm:hidden pt-2">
                <LanguageSelector dark />
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs sm:text-sm text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  {t.hero.trust1}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  {t.hero.trust2}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  {t.hero.trust3}
                </span>
              </div>
            </motion.div>

            {/* Right Column: Live Fintrix-Style Dashboard Preview */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="rounded-2xl bg-slate-900/90 border border-slate-700/80 p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                      FY 2025-26 Live Preview
                    </p>
                    <h3 className="text-lg font-bold text-white mt-0.5">
                      Interactive Tax Savings Estimator
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Scale className="w-5 h-5" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-300">Annual Gross Income</span>
                    <span className="font-bold text-white">{formatINR(previewIncome)}</span>
                  </div>
                  <input
                    type="range"
                    min={600000}
                    max={3500000}
                    step={50000}
                    value={previewIncome}
                    onChange={(e) => setPreviewIncome(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                    aria-label="Annual Gross Income Slider"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>₹6L</span>
                    <span>₹15L</span>
                    <span>₹25L</span>
                    <span>₹35L</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700/70 p-3.5">
                    <p className="text-xs text-slate-400">Old Regime Tax</p>
                    <p className="text-lg font-bold text-slate-100 mt-1">{formatINR(preview.oldTax)}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 p-3.5">
                    <p className="text-xs text-emerald-300">New Regime Tax</p>
                    <p className="text-lg font-bold text-emerald-400 mt-1">{formatINR(preview.newTax)}</p>
                  </div>
                </div>

                <div className="h-36 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={previewChartData} layout="vertical" margin={{ left: 10, right: 16 }}>
                      <XAxis type="number" hide />
                      <YAxis
                        type="category"
                        dataKey="name"
                        tick={{ fill: "#CBD5E1", fontSize: 12 }}
                        width={90}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(val) => formatINR(val)}
                        contentStyle={{
                          backgroundColor: "#0F172A",
                          borderColor: "#334155",
                          borderRadius: "10px",
                          color: "#F8FAFC",
                        }}
                      />
                      <Bar dataKey="tax" radius={[0, 8, 8, 0]} barSize={22}>
                        {previewChartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-3 text-sm">
                  <span className="text-slate-200">
                    Optimal: <strong className="text-emerald-400">{preview.recommended}</strong>
                  </span>
                  <span className="font-bold text-emerald-300">
                    Save {formatINR(preview.savings)}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            {t.sections.featuresTitle}
          </h2>
          <p className="mt-3 text-slate-600 text-base sm:text-lg">{t.sections.featuresSubtitle}</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {t.features.map((feat, idx) => {
            const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
                className="fintrix-card rounded-2xl p-6"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">{feat.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Old vs New Regime Comparison Preview */}
      <section id="comparison" className="py-16 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
              {t.sections.regimeTitle}
            </h2>
            <p className="mt-2 text-slate-600">{t.sections.regimeSubtitle}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="fintrix-card rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Old Tax Regime
                </h3>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                  Deduction-Rich
                </span>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ₹50,000 Standard Deduction for Salaried
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Section 80C (₹1.5L), 80D Health Insurance, 80CCD(1B) NPS
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  HRA Exemption &amp; Section 24(b) Home Loan Interest (₹2L)
                </li>
              </ul>
            </div>

            <div className="fintrix-card rounded-2xl p-6 border-emerald-500/30 bg-emerald-50/20">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-xl font-bold text-slate-900">
                  New Tax Regime (FY 2025-26+)
                </h3>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  Lower Slabs &amp; ₹12L Rebate
                </span>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ₹75,000 Standard Deduction for Salaried
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Zero tax up to ₹12,00,000 taxable income u/s 87A (₹12.75L CTC)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Employer NPS u/s 80CCD(2) up to 14% allowed
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
            {t.sections.howTitle}
          </h2>
          <p className="mt-2 text-slate-600">{t.sections.howSubtitle}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {t.howSteps.map((st, idx) => (
            <div key={idx} className="fintrix-card rounded-2xl p-6 relative">
              <span className="font-display text-3xl font-extrabold text-emerald-600/25">
                {st.step}
              </span>
              <h3 className="font-display text-lg font-bold text-slate-900 mt-2">{st.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{st.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="py-16 bg-slate-100/70 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {t.sections.testimonialsTitle}
            </h2>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
              {t.sections.testimonialsBadge}
            </span>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {SAMPLE_TESTIMONIALS.map((item, idx) => (
              <div key={idx} className="fintrix-card rounded-2xl p-6 flex flex-col justify-between">
                <p className="text-sm text-slate-600 leading-relaxed italic">“{item.quote}”</p>
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <p className="font-semibold text-sm text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#071120] text-slate-400 py-12 border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-3 max-w-md">
            <BrandLogo variant="navbar" darkBg />
            <p className="text-sm leading-relaxed">{t.sections.footerDesc}</p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 text-sm">
            <Link to="/auth" className="hover:text-emerald-400 transition-colors">
              {t.nav.login}
            </Link>
            <Link to="/auth?mode=register" className="hover:text-emerald-400 transition-colors">
              {t.nav.getStarted}
            </Link>
            <LanguageSelector dark />
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-slate-800/80 text-xs text-slate-500 flex flex-wrap justify-between gap-4">
          <span>© {new Date().getFullYear()} TAXGUIDE AI. {t.tagline}</span>
          <span>Educational &amp; Tax Planning Platform • Indian Income Tax Rules (FY 2024-25 to 2026-27)</span>
        </div>
      </footer>
    </div>
  );
}
