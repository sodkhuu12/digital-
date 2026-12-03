"use client";

import Link from "next/link";
import { useState } from "react";
import { useT } from "@/components/prefs";
import { fmt } from "@/lib/data";
import type { ShopTour } from "@/lib/server/shop";

const sorts = { popular: "Үнэлгээгээр", low: "Үнэ: бага → их", high: "Үнэ: их → бага" } as const;

export function TourList({ slug, tours }: { slug: string; tours: ShopTour[] }) {
  const tr = useT();
  const cats = ["Бүгд", ...new Set(tours.map((t) => t.category))];
  const [cat, setCat] = useState("Бүгд");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<keyof typeof sorts>("popular");
  const list = tours
    .filter((t) => (cat === "Бүгд" || t.category === cat) && `${t.title} ${t.location}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : b.rating - a.rating));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {cats.map((c) => <button key={c} onClick={() => setCat(c)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${cat === c ? "bg-fg text-surface shadow-sm" : "ring-1 ring-slate-200 hover:bg-slate-50"}`}>{tr(c)}</button>)}
        </div>
        <input className="input ml-auto max-w-56" placeholder={tr("🔍 Хайх…")} value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof sorts)}>
          {Object.entries(sorts).map(([k, v]) => <option key={k} value={k}>{tr(v)}</option>)}
        </select>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((t, i) => (
          <Link key={t.id} href={`/shop/${slug}/tour/${t.slug}`} style={{ animationDelay: `${i * 60}ms` }} className="card card-hover group animate-fade-up overflow-hidden">
            <div className={`relative grid h-44 place-items-center bg-gradient-to-br ${t.gradient}`}>
              <span className="text-7xl drop-shadow-lg transition duration-500 group-hover:-rotate-6 group-hover:scale-115">{t.emoji}</span>
              <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-medium">{tr(t.category)}</span>
              <span className="absolute right-3 top-3 rounded-full bg-black/40 px-2.5 py-1 text-xs font-medium text-white">★ {t.rating.toFixed(1)}</span>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">📍 {t.location} · {tr("{n} өдөр", { n: t.days })}</p>
              <h3 className="mt-1 font-semibold">{t.title}</h3>
              <div className="mt-4 flex items-end justify-between">
                <p className="text-lg font-bold text-brand-700">{fmt(t.price)}<span className="text-xs font-normal text-slate-500"> {tr("/хүн")}</span></p>
                <span className="text-sm font-medium text-brand-600 transition group-hover:translate-x-1">{tr("Дэлгэрэнгүй →")}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {list.length === 0 && <p className="animate-fade-in py-16 text-center text-slate-500">{tr("Хайлтад тохирох аялал олдсонгүй.")}</p>}
    </>
  );
}
