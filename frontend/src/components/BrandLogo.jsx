import React from "react";

export default function BrandLogo({ variant = "navbar", darkBg = true }) {
  const sizes = {
    hero: { icon: "w-14 h-14 sm:w-16 sm:h-16", title: "text-2xl sm:text-3xl", sub: "text-xs" },
    navbar: { icon: "w-10 h-10", title: "text-lg sm:text-xl", sub: "text-[10px]" },
    sidebar: { icon: "w-10 h-10", title: "text-lg", sub: "text-[10px]" },
  };
  const s = sizes[variant] || sizes.navbar;

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        className={`${s.icon} shrink-0 drop-shadow-md`}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tgShield" x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0A192F" />
            <stop offset="100%" stopColor="#122B4D" />
          </linearGradient>
          <linearGradient id="tgArrow" x1="18" y1="42" x2="48" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
        </defs>
        {/* Financial Shield */}
        <path
          d="M32 4L10 13V30C10 44.5 19.4 56.8 32 60C44.6 56.8 54 44.5 54 30V13L32 4Z"
          fill="url(#tgShield)"
          stroke="#10B981"
          strokeWidth="2.4"
        />
        {/* Upward Growth Arrow */}
        <path
          d="M18 39L28 29L34 34L46 21"
          stroke="url(#tgArrow)"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M38.5 21H46V28.5"
          stroke="#34D399"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* AI Intelligence Node */}
        <circle cx="23.5" cy="20.5" r="2.6" fill="#38BDF8" />
        <path
          d="M23.5 15V17.2M23.5 23.8V26M18 20.5H20.2M26.8 20.5H29"
          stroke="#38BDF8"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight ${s.title} ${
            darkBg ? "text-white" : "text-slate-900"
          }`}
        >
          TAXGUIDE <span className="text-emerald-400">AI</span>
        </span>
        <span
          className={`mt-0.5 font-medium tracking-wider uppercase ${s.sub} ${
            darkBg ? "text-slate-400" : "text-slate-500"
          }`}
        >
          Wealth &amp; Tax Intelligence
        </span>
      </div>
    </div>
  );
}
