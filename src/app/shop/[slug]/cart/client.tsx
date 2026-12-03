"use client";

import Link from "next/link";
import { useT } from "@/components/prefs";
import { fmt } from "@/lib/data";
import type { ShopTour } from "@/lib/server/shop";
import { useCart } from "@/lib/store";
import { LineThumb, LineTitle, PromoField, Totals, useCartView } from "../cart-lines";

export function CartClient({ slug, tours }: { slug: string; tours: ShopTour[] }) {
  const { setQty, remove } = useCart();
  const tr = useT();
  const { views, subtotal, discount, total, ready } = useCartView(tours, slug);

  if (!ready) return <div className="skeleton h-64" />;
  if (views.length === 0)
    return (
      <div className="animate-fade-up py-20 text-center">
        <p className="text-6xl">🧳</p>
        <h1 className="mt-4 text-2xl font-semibold">{tr("Сагс хоосон байна")}</h1>
        <p className="mt-2 text-slate-500">{tr("Өрөө эсвэл аялал сонгоод энд нэмнэ үү.")}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href={`/shop/${slug}/stay`} className="btn-primary">{tr("Өрөө захиалах")}</Link>
          <Link href={`/shop/${slug}#tours`} className="btn-ghost">{tr("Аялал үзэх")}</Link>
        </div>
      </div>
    );

  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">{tr("Сагс")}</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3">
          {views.map((v, i) => {
            const qty = v.line.kind === "tour" ? v.line.qty : v.line.rooms;
            return (
              <li key={v.id} className="card flex animate-fade-up items-center gap-4 p-4" style={{ animationDelay: `${i * 50}ms` }}>
                <LineThumb v={v} />
                <div className="min-w-0 flex-1">
                  <LineTitle v={v} />
                  <p className="text-sm text-slate-500">{v.sub}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <button onClick={() => setQty(v.id, qty - 1)} className="size-7 rounded-lg ring-1 ring-slate-200 hover:bg-slate-50" aria-label="−">−</button>
                    <span className="w-6 text-center text-sm tabular-nums">{qty}</span>
                    <button onClick={() => setQty(v.id, Math.min(v.max, qty + 1))} className="size-7 rounded-lg ring-1 ring-slate-200 hover:bg-slate-50" aria-label="+">+</button>
                    <span className="text-xs text-slate-400">{v.line.kind === "tour" ? tr("хүн") : tr("өрөө")}</span>
                    <button onClick={() => remove(v.id)} className="ml-3 text-xs text-rose-600 hover:underline">{tr("Устгах")}</button>
                  </div>
                </div>
                <p className="font-semibold tabular-nums">{fmt(v.price)}</p>
              </li>
            );
          })}
        </ul>
        <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-24">
          <h2 className="font-semibold">{tr("Захиалгын хураангуй")}</h2>
          <PromoField slug={slug} />
          <Totals subtotal={subtotal} discount={discount} total={total} />
          <Link href={`/shop/${slug}/checkout`} className="btn-primary w-full py-3">{tr("Төлбөр төлөх →")}</Link>
          <Link href={`/shop/${slug}`} className="btn-ghost w-full">{tr("Үргэлжлүүлэн үзэх")}</Link>
          <p className="text-center text-xs text-slate-400">{tr("Өрөөний эцсийн үнийг төлбөрийн үед дахин шалгана")}</p>
        </aside>
      </div>
    </>
  );
}
