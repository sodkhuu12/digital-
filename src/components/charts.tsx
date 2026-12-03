"use client";

import { useState } from "react";
import { fmt } from "@/lib/data";
import { CountUp } from "./motion";
import { useT } from "./prefs";
import type { T } from "@/i18n/translate";

type Day = { label: string; date: string; pos: number; online: number; pms: number };

const series = [
  { key: "pms", label: "PMS", color: "bg-brand-500", dot: "bg-brand-500" },
  { key: "online", label: "Онлайн", color: "bg-violet-500", dot: "bg-violet-500" },
  { key: "pos", label: "POS", color: "bg-emerald-500", dot: "bg-emerald-500" },
] as const;

const short = (n: number, t: T) => (n >= 1e6 ? t("{n}сая", { n: (n / 1e6).toFixed(1) }) : n >= 1e3 ? t("{n}мян", { n: Math.round(n / 1e3) }) : String(n));

/** Овоолсон баганан график — 7 хоногийн орлого суваг тус бүрээр */
export function RevenueChart({ days, title = "Сүүлийн 7 хоногийн орлого" }: { days: Day[]; title?: string }) {
  const t = useT();
  const [hover, setHover] = useState<number | null>(null);
  const totals = days.map((d) => Math.max(0, d.pms) + Math.max(0, d.online) + Math.max(0, d.pos));
  const max = Math.max(...totals, 1);
  const sum = totals.reduce((a, b) => a + b, 0);
  const ticks = [1, 0.5, 0].map((f) => Math.round(max * f));
  const dense = days.length > 14;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{t(title)}</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums"><CountUp value={sum} kind="money" /></p>
        </div>
        <div className="flex gap-4 text-xs text-slate-500">
          {series.map((s) => <span key={s.key} className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${s.dot}`} />{t(s.label)}</span>)}
        </div>
      </div>
      <div className="relative mt-6 grid grid-cols-[48px_minmax(0,1fr)] gap-2">
        <div className="flex h-56 flex-col justify-between text-right text-[11px] tabular-nums text-slate-400">
          {ticks.map((v) => <span key={v}>{short(v, t)}</span>)}
        </div>
        <div className="relative h-56">
          <div className="absolute inset-0 flex flex-col justify-between">
            {ticks.map((v) => <div key={v} className="border-t border-dashed border-slate-200" />)}
          </div>
          <div className={`relative flex h-full items-end ${dense ? "gap-[3px]" : "gap-3"}`}>
            {days.map((d, i) => (
              <div
                key={d.date}
                className="group relative flex h-full min-w-0 flex-1 cursor-default flex-col justify-end"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                <div
                  className={`flex origin-bottom animate-grow flex-col-reverse overflow-hidden transition-opacity duration-200 ${dense ? "rounded-sm" : "rounded-lg"}`}
                  style={{ height: `${(totals[i] / max) * 100}%`, animationDelay: `${i * (dense ? 20 : 70)}ms`, opacity: hover === null || hover === i ? 1 : 0.45 }}
                >
                  {series.map((s) => {
                    const v = Math.max(0, d[s.key]);
                    return v > 0 ? <div key={s.key} className={s.color} style={{ height: `${(v / (totals[i] || 1)) * 100}%` }} /> : null;
                  })}
                </div>
                {totals[i] === 0 && <div className="h-1 rounded-full bg-slate-200" />}
                {hover === i && (
                  <div className="absolute bottom-full left-1/2 z-10 mb-2 w-44 -translate-x-1/2 animate-scale-in rounded-xl bg-ink p-3 text-xs text-white shadow-xl ring-1 ring-white/10">
                    <p className="mb-1.5 font-medium">{d.date}</p>
                    {series.map((s) => (
                      <p key={s.key} className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5"><span className={`size-1.5 rounded-full ${s.dot}`} />{t(s.label)}</span><span className="tabular-nums">{fmt(d[s.key])}</span></p>
                    ))}
                    <p className="mt-1.5 flex justify-between border-t border-white/10 pt-1.5 font-semibold"><span>{t("Нийт")}</span><span className="tabular-nums">{fmt(totals[i])}</span></p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div />
        <div className={`flex ${dense ? "gap-[3px]" : "gap-3"}`}>
          {days.map((d, i) => (
            <span key={d.date} className={`min-w-0 flex-1 text-center ${dense ? "text-[9px]" : "text-[11px]"} ${hover === i ? "font-medium text-fg" : "text-slate-400"}`}>
              {dense && i % 2 === 1 && hover !== i ? "" : d.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Donut({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const r = 42;
  const c = 2 * Math.PI * r;
  const segs = parts.reduce<{ p: (typeof parts)[number]; len: number; off: number }[]>((out, p) => {
    const off = out.length ? out[out.length - 1].off + out[out.length - 1].len : 0;
    return [...out, { p, len: (p.value / total) * c, off }];
  }, []);
  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 100 100" className="size-32 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-slate-100)" strokeWidth="12" />
        {segs.map(({ p, len, off }) => (
          <circle key={p.label} cx="50" cy="50" r={r} fill="none" stroke={p.color} strokeWidth="12"
            strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} className="transition-all duration-700" />
        ))}
      </svg>
      <ul className="space-y-2 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ background: p.color }} />
            <span className="text-slate-600">{p.label}</span>
            <span className="ml-2 font-semibold tabular-nums">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
