"use client";

import Link from "next/link";
import { useState } from "react";
import { checkPromo } from "@/app/actions/shop";
import { useT } from "@/components/prefs";
import { fmt, nightsBetween } from "@/lib/data";
import { applyDiscount } from "@/lib/rates";
import type { ShopTour } from "@/lib/server/shop";
import { lineId, useCart, type CartLine } from "@/lib/store";

export type LineView = { id: string; line: CartLine; title: string; sub: string; emoji: string; gradient: string; price: number; href?: string; max: number };

const roomEmoji = (type: string) => (/гэр|ger/i.test(type) ? "⛺" : /делюкс|deluxe/i.test(type) ? "🛋️" : /люкс|сюит|suite/i.test(type) ? "👑" : "🛏️");

/** Сагсны мөр бүрийг харуулах мэдээлэл + нийт дүн (урамшуулал хассан) */
export function useCartView(tours: ShopTour[], slug: string) {
  const { lines, promo, ready } = useCart();
  const t = useT();
  const views: LineView[] = lines.flatMap((l): LineView[] => {
    if (l.kind === "tour") {
      const tour = tours.find((x) => x.id === l.tourId);
      if (!tour) return [];
      return [{
        id: lineId(l), line: l, title: tour.title, emoji: tour.emoji, gradient: tour.gradient, price: tour.price * l.qty, max: tour.seats,
        href: `/shop/${slug}/tour/${tour.slug}`, sub: `📅 ${l.date} · ${t("{n} өдөр", { n: tour.days })} · ${t("{n} хүн", { n: l.qty })}`,
      }];
    }
    return [{
      id: lineId(l), line: l, title: `${t(l.type)} · ${l.property}`, emoji: roomEmoji(l.type), gradient: "from-brand-400 to-brand-700", price: l.total, max: 20,
      sub: `🗓 ${l.checkIn} → ${l.checkOut} · ${t("{n} шөнө", { n: nightsBetween(l.checkIn, l.checkOut) })} · ${t("{r} өрөө, {g} зочин", { r: l.rooms, g: l.guests })}`,
    }];
  });
  const subtotal = views.reduce((a, v) => a + v.price, 0);
  const discount = promo ? views.reduce((a, v) => a + applyDiscount(v.price, promo.percent), 0) : 0;
  return { views, subtotal, discount, total: subtotal - discount, ready, promo };
}

export function PromoField({ slug }: { slug: string }) {
  const { promo, setPromo } = useCart();
  const t = useT();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (promo)
    return (
      <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-emerald-200">
        <span>🎟 <b>{promo.code}</b> · −{promo.percent}%</span>
        <button type="button" className="text-xs underline" onClick={() => setPromo(null)}>{t("Хасах")}</button>
      </div>
    );
  return (
    <div>
      <div className="flex gap-2">
        <input className="input py-2 uppercase" placeholder={t("Урамшууллын код")} value={code} onChange={(e) => { setCode(e.target.value); setErr(""); }} />
        <button
          type="button"
          className="btn-ghost shrink-0 px-3"
          disabled={!code.trim() || busy}
          onClick={async () => {
            setBusy(true);
            const r = await checkPromo(slug, code);
            setBusy(false);
            if (r.ok) setPromo({ code: r.code, percent: r.percent });
            else setErr(r.error);
          }}
        >
          {busy ? "…" : t("Хэрэглэх")}
        </button>
      </div>
      {err && <p className="mt-1 text-xs text-rose-600">{err}</p>}
    </div>
  );
}

export function Totals({ subtotal, discount, total }: { subtotal: number; discount: number; total: number }) {
  const t = useT();
  return (
    <div className="space-y-1.5 border-t border-slate-100 pt-4 text-sm">
      {discount > 0 && (
        <>
          <div className="flex justify-between text-slate-500"><span>{t("Дүн")}</span><span className="tabular-nums">{fmt(subtotal)}</span></div>
          <div className="flex justify-between text-emerald-600"><span>{t("Хөнгөлөлт")}</span><span className="tabular-nums">−{fmt(discount)}</span></div>
        </>
      )}
      <div className="flex justify-between text-lg font-semibold text-fg"><span>{t("Нийт")}</span><span className="tabular-nums">{fmt(total)}</span></div>
      <p className="text-xs text-slate-400">{t("НӨАТ багтсан")}</p>
    </div>
  );
}

export function LineThumb({ v, size = "size-20 text-4xl" }: { v: LineView; size?: string }) {
  return <div className={`grid shrink-0 place-items-center rounded-xl bg-gradient-to-br ${v.gradient} ${size}`}>{v.emoji}</div>;
}

export function LineTitle({ v }: { v: LineView }) {
  return v.href ? <Link href={v.href} className="font-semibold hover:underline">{v.title}</Link> : <span className="font-semibold">{v.title}</span>;
}
