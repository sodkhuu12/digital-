"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useT } from "@/components/prefs";

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Огноо + зочны тоогоор өрөө хайх самбар (нүүр хуудас, өрөөний хуудсанд) */
export function StaySearch({ slug, today, initial, compact = false }: { slug: string; today: string; initial?: { checkIn: string; checkOut: string; guests: number }; compact?: boolean }) {
  const t = useT();
  const router = useRouter();
  const [checkIn, setIn] = useState(initial?.checkIn ?? today);
  const [checkOut, setOut] = useState(initial?.checkOut ?? addDays(today, 1));
  const [guests, setGuests] = useState(initial?.guests ?? 2);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    router.push(`/shop/${slug}/stay?in=${checkIn}&out=${checkOut}&g=${guests}`);
  };
  const box = compact ? "" : "rounded-2xl bg-surface p-2 shadow-[0_20px_60px_-20px_rgba(16,24,40,0.45)] ring-1 ring-slate-200/70";
  return (
    <form onSubmit={submit} className={`grid gap-2 sm:grid-cols-[1fr_1fr_120px_auto] ${box}`}>
      <label className="rounded-xl px-3 py-2 ring-1 ring-slate-200 focus-within:ring-brand-500">
        <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500">{t("Ирэх")}</span>
        <input type="date" min={today} value={checkIn} onChange={(e) => { setIn(e.target.value); if (e.target.value >= checkOut) setOut(addDays(e.target.value, 1)); }} className="w-full bg-transparent text-sm font-medium text-fg outline-none" required />
      </label>
      <label className="rounded-xl px-3 py-2 ring-1 ring-slate-200 focus-within:ring-brand-500">
        <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500">{t("Гарах")}</span>
        <input type="date" min={addDays(checkIn, 1)} value={checkOut} onChange={(e) => setOut(e.target.value)} className="w-full bg-transparent text-sm font-medium text-fg outline-none" required />
      </label>
      <label className="rounded-xl px-3 py-2 ring-1 ring-slate-200 focus-within:ring-brand-500">
        <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500">{t("Зочин")}</span>
        <input type="number" min={1} max={50} value={guests} onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))} className="w-full bg-transparent text-sm font-medium text-fg outline-none" />
      </label>
      <button className="btn-primary px-6 py-3">{t("Сул өрөө хайх")}</button>
    </form>
  );
}
