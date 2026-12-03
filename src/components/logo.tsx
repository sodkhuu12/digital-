import { useId } from "react";

export const BRAND = { name: "Digital Business", first: "Digital", second: "Business", tagline: "Connect · Share · Grow" };

/** "D" тэмдэг: зүүн талын пиксел дөрвөлжин, D хэлбэр, дотор нь нэрийн хуудас */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}a`} x1="12" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2bc0ff" />
          <stop offset="0.55" stopColor="#1a7cf5" />
          <stop offset="1" stopColor="#1546d8" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="14" y1="58" x2="50" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#21b4ff" />
          <stop offset="1" stopColor="#1d3fd1" />
        </linearGradient>
      </defs>
      {/* пиксел дөрвөлжнүүд */}
      <rect x="9" y="12" width="4.5" height="4.5" rx="0.8" fill="#2bc0ff" />
      <rect x="4" y="19" width="4" height="4" rx="0.8" fill="#1a8cf8" />
      <rect x="11.5" y="20" width="5" height="5" rx="0.9" fill="#1a7cf5" />
      <rect x="10" y="28" width="3.8" height="3.8" rx="0.8" fill="#1d5ee6" />
      {/* D хэлбэр (дотор нь цонхтой) */}
      <path
        fillRule="evenodd"
        fill={`url(#${id}a)`}
        d="M22 8h13c13.8 0 25 10.7 25 24s-11.2 24-25 24H15.5L22 8Zm6.2 12.5L24.6 46H35c7.6 0 13.6-6 13.6-13.3 0-7.2-5.6-12.2-12.8-12.2h-7.6Z"
      />
      {/* доод долгио */}
      <path fill={`url(#${id}b)`} opacity="0.9" d="M15.5 56c5-6.5 12.5-10.5 21-11 7-.4 13 1.6 17.6 4.8A24.6 24.6 0 0 1 35 56H15.5Z" />
      {/* нэрийн хуудас */}
      <rect x="27.5" y="22.5" width="19" height="13" rx="3" fill="#0b1630" />
      <circle cx="32.2" cy="27.4" r="1.9" fill="#fff" />
      <path d="M29.3 33.2c.3-1.8 1.5-2.8 2.9-2.8s2.6 1 2.9 2.8Z" fill="#fff" />
      <rect x="37" y="25.8" width="7.2" height="1.4" rx="0.7" fill="#4aa8ff" />
      <rect x="37" y="28.6" width="5.8" height="1.4" rx="0.7" fill="#3b82f6" />
      <rect x="37" y="31.4" width="4.4" height="1.4" rx="0.7" fill="#3b6ff0" />
    </svg>
  );
}

/**
 * variant: "inline" — навигацид нэг мөрөөр, "stacked" — том, tagline-тай
 * dark: үргэлж бараан дэвсгэр дээр (sidebar г.м)
 */
export function Logo({ dark = false, compact = false, variant = "inline" }: { dark?: boolean; compact?: boolean; variant?: "inline" | "stacked" }) {
  if (variant === "stacked")
    return (
      <span className="flex items-center gap-4">
        <LogoMark className="size-16 drop-shadow-[0_8px_24px_rgba(26,124,245,0.45)]" />
        <span className={`h-14 w-px ${dark ? "bg-white/25" : "bg-slate-300"}`} />
        <span className="leading-none">
          <span className={`block text-3xl font-semibold tracking-tight ${dark ? "text-white" : "text-fg"}`}>{BRAND.first}</span>
          <span className={`block bg-gradient-to-r bg-clip-text text-3xl font-semibold tracking-tight text-transparent ${dark ? "from-[#6fd6ff] to-[#3ea2ff]" : "from-[#21b4ff] to-[#1a7cf5]"}`}>{BRAND.second}</span>
          <span className={`mt-2 block text-[10px] font-medium uppercase tracking-[0.32em] ${dark ? "text-white/70" : "text-slate-500"}`}>{BRAND.tagline}</span>
        </span>
      </span>
    );
  return (
    <span className="group/logo flex items-center gap-2.5">
      <LogoMark className="size-8 transition-transform duration-500 group-hover/logo:-rotate-6 group-hover/logo:scale-105" />
      {!compact && (
        <span className={`text-[17px] font-semibold tracking-tight ${dark ? "text-white" : "text-fg"}`}>
          {BRAND.first} <span className={dark ? "text-[#4cc4ff]" : "text-[#1a8cf8] dark:text-[#4cc4ff]"}>{BRAND.second}</span>
        </span>
      )}
    </span>
  );
}
