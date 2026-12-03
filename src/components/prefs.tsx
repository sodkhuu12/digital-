"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { LOCALE_COOKIE, THEME_COOKIE, type Locale, type Theme } from "@/i18n/config";
import { createT, type T } from "@/i18n/translate";

type Prefs = {
  locale: Locale;
  t: T;
  setLocale: (l: Locale) => void;
  switching: boolean;
  theme: Theme;
  setTheme: (t: Theme, origin?: { x: number; y: number }) => void;
};

const Ctx = createContext<Prefs | null>(null);
const YEAR = 60 * 60 * 24 * 365;
const setCookie = (k: string, v: string) => (document.cookie = `${k}=${v}; path=/; max-age=${YEAR}; samesite=lax`);

export function applyTheme(theme: Theme, animate = true) {
  const root = document.documentElement;
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  if (animate) {
    root.classList.add("theme-anim");
    window.setTimeout(() => root.classList.remove("theme-anim"), 400);
  }
  root.classList.toggle("dark", dark);
}

export function PrefsProvider({ locale, theme: initialTheme, children }: { locale: Locale; theme: Theme; children: ReactNode }) {
  const router = useRouter();
  const [switching, start] = useTransition();
  const [theme, setThemeState] = useState(initialTheme);
  const t = useMemo(() => createT(locale), [locale]);

  const setLocale = useCallback(
    (l: Locale) => {
      setCookie(LOCALE_COOKIE, l);
      document.documentElement.lang = l;
      start(() => router.refresh());
    },
    [router]
  );

  const setTheme = useCallback((next: Theme, origin?: { x: number; y: number }) => {
    setCookie(THEME_COOKIE, next);
    setThemeState(next);
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!doc.startViewTransition || reduce || !origin) return applyTheme(next);
    // Дарсан цэгээс дугуй хэлбэрээр шинэ өнгө тархана
    const r = Math.hypot(Math.max(origin.x, innerWidth - origin.x), Math.max(origin.y, innerHeight - origin.y));
    const vt = doc.startViewTransition(() => applyTheme(next, false));
    vt.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${origin.x}px ${origin.y}px)`, `circle(${r}px at ${origin.x}px ${origin.y}px)`] },
        { duration: 550, easing: "cubic-bezier(0.16, 1, 0.3, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
  }, []);

  // "system" үед OS-ийн өөрчлөлтийг дагана
  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);

  const value = useMemo(() => ({ locale, t, setLocale, switching, theme, setTheme }), [locale, t, setLocale, switching, theme, setTheme]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs must be used inside PrefsProvider");
  return v;
}
export const useT = () => usePrefs().t;

const icons = {
  light: (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),
  dark: (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  ),
  system: (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  ),
};

/** Сегментлэсэн сонгогч — идэвхтэй хэсэг дээгүүр "pill" гулсана */
function Segmented<V extends string>({ value, options, onChange, label, tone = "auto" }: { value: V; options: { v: V; node: ReactNode; title: string }[]; onChange: (v: V, origin: { x: number; y: number }) => void; label: string; tone?: "auto" | "dark" }) {
  const i = Math.max(0, options.findIndex((o) => o.v === value));
  const darkTone = tone === "dark";
  return (
    <div role="radiogroup" aria-label={label} className={`relative inline-grid rounded-full p-0.5 ring-1 ${darkTone ? "bg-white/5 ring-white/10" : "bg-slate-100 ring-slate-200/70"}`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      <span
        aria-hidden
        className={`absolute bottom-0.5 top-0.5 rounded-full shadow-sm transition-transform duration-300 ease-[var(--ease-spring)] ${darkTone ? "bg-white/15" : "bg-surface"}`}
        style={{ width: `calc((100% - 4px) / ${options.length})`, left: 2, transform: `translateX(${i * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={o.v === value}
          title={o.title}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            onChange(o.v, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
          }}
          className={`relative z-10 grid h-7 min-w-8 place-items-center px-2 text-xs font-semibold transition-colors ${o.v === value ? (darkTone ? "text-white" : "text-fg") : darkTone ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-fg"}`}
        >
          {o.node}
        </button>
      ))}
    </div>
  );
}

export function ThemeSwitch({ tone }: { tone?: "auto" | "dark" }) {
  const { theme, setTheme, t } = usePrefs();
  return (
    <Segmented
      tone={tone}
      label={t("Өнгөний горим")}
      value={theme}
      onChange={setTheme}
      options={[
        { v: "light", node: icons.light, title: t("Цайвар") },
        { v: "dark", node: icons.dark, title: t("Бараан") },
        { v: "system", node: icons.system, title: t("Системийн") },
      ]}
    />
  );
}

export function LangSwitch({ tone }: { tone?: "auto" | "dark" }) {
  const { locale, setLocale, t, switching } = usePrefs();
  return (
    <span className={switching ? "opacity-60 transition-opacity" : "transition-opacity"}>
      <Segmented
        tone={tone}
        label={t("Хэл")}
        value={locale}
        onChange={(l) => setLocale(l)}
        options={[
          { v: "mn", node: "MN", title: "Монгол" },
          { v: "en", node: "EN", title: "English" },
        ]}
      />
    </span>
  );
}
