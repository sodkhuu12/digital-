"use client";

import Link from "next/link";
import { useT } from "@/components/prefs";
import { fmt } from "@/lib/data";
import type { ShopTour } from "@/lib/server/shop";
import { useCart } from "@/lib/store";

export function CartClient({ slug, tours }: { slug: string; tours: ShopTour[] }) {
  const { lines, update, ready } = useCart();
  const tr = useT();
  const valid = lines.filter((l) => tours.some((t) => t.id === l.tourId));
  const total = valid.reduce((a, l) => a + (tours.find((t) => t.id === l.tourId)?.price ?? 0) * l.qty, 0);

  if (!ready) return <div className="h-64 animate-pulse rounded-3xl bg-slate-50" />;
  if (valid.length === 0)
    return (
      <div className="py-20 text-center">
        <p className="text-6xl">🛒</p>
        <h1 className="mt-4 text-2xl font-bold">{tr("Сагс хоосон байна")}</h1>
        <Link href={`/shop/${slug}`} className="btn-primary mt-6">{tr("Аялал үзэх")}</Link>
      </div>
    );

  return (
    <>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">{tr("Сагс")}</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <ul className="space-y-3">
          {valid.map((c) => {
            const t = tours.find((x) => x.id === c.tourId)!;
            return (
              <li key={`${c.tourId}-${c.date}`} className="card flex items-center gap-4 p-4">
                <div className={`grid size-20 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-4xl ${t.gradient}`}>{t.emoji}</div>
                <div className="min-w-0 flex-1">
                  <Link href={`/shop/${slug}/tour/${t.slug}`} className="font-semibold hover:underline">{t.title}</Link>
                  <p className="text-sm text-slate-500">📅 {c.date} · {tr("{n} өдөр", { n: t.days })} · {fmt(t.price)}{tr("/хүн")}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <button onClick={() => update(t.id, c.qty - 1)} className="size-7 rounded-lg ring-1 ring-slate-200">−</button>
                    <span className="w-6 text-center text-sm tabular-nums">{c.qty}</span>
                    <button onClick={() => update(t.id, Math.min(t.seats, c.qty + 1))} className="size-7 rounded-lg ring-1 ring-slate-200">+</button>
                    <button onClick={() => update(t.id, 0)} className="ml-3 text-xs text-rose-600 hover:underline">{tr("Устгах")}</button>
                  </div>
                </div>
                <p className="font-bold tabular-nums">{fmt(t.price * c.qty)}</p>
              </li>
            );
          })}
        </ul>
        <aside className="card h-fit p-6">
          <div className="flex justify-between text-lg font-bold"><span>{tr("Нийт")}</span><span className="tabular-nums">{fmt(total)}</span></div>
          <p className="mt-1 text-xs text-slate-500">{tr("НӨАТ багтсан")}</p>
          <Link href={`/shop/${slug}/checkout`} className="btn-primary mt-6 w-full py-3">{tr("Төлбөр төлөх →")}</Link>
          <Link href={`/shop/${slug}`} className="btn-ghost mt-2 w-full">{tr("Үргэлжлүүлэн үзэх")}</Link>
        </aside>
      </div>
    </>
  );
}
