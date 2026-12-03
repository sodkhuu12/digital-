"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { tourAvailability } from "@/app/actions/shop";
import { useT } from "@/components/prefs";
import { fmt } from "@/lib/data";
import { useCart } from "@/lib/store";

export function AddToCart({ slug, tourId, price, seats, today }: { slug: string; tourId: string; price: number; seats: number; today: string }) {
  const { addTour } = useCart();
  const t = useT();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [date, setDate] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  const [err, setErr] = useState("");

  // Сонгосон өдрийн үлдсэн суудлыг шалгана
  useEffect(() => {
    if (!date) return;
    let live = true;
    tourAvailability(slug, tourId, date).then((n) => live && setLeft(n));
    return () => { live = false; };
  }, [slug, tourId, date]);

  const max = left ?? seats;
  const submit = (go: boolean) => {
    if (!date) return setErr(t("Аяллын огноо сонгоно уу."));
    if (date < today) return setErr(t("Өнгөрсөн огноо сонгох боломжгүй."));
    if (left !== null && qty > left) return setErr(t("Энэ өдөр {n} суудал үлдсэн", { n: left }));
    addTour(tourId, qty, date);
    router.push(`/shop/${slug}/${go ? "checkout" : "cart"}`);
  };

  return (
    <div className="mt-6 space-y-4">
      <div>
        <label className="label" htmlFor="date">{t("Эхлэх огноо")}</label>
        <input id="date" type="date" min={today} className="input" value={date} onChange={(e) => { setDate(e.target.value); setLeft(null); setErr(""); }} />
        {date && left !== null && (
          <p className={`mt-1.5 text-xs font-medium ${left === 0 ? "text-rose-600" : left <= 5 ? "text-amber-600" : "text-emerald-600"}`}>
            {left === 0 ? t("Энэ өдөр суудал дүүрсэн") : t("{n} суудал үлдсэн", { n: left })}
          </p>
        )}
      </div>
      <div>
        <label className="label">{t("Хүний тоо")}</label>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="btn-ghost size-10 p-0" aria-label="−">−</button>
          <span className="w-10 text-center font-semibold tabular-nums">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(Math.max(1, max), q + 1))} className="btn-ghost size-10 p-0" aria-label="+">+</button>
        </div>
      </div>
      <div className="flex justify-between border-t border-slate-100 pt-4 font-semibold"><span>{t("Нийт")}</span><span className="tabular-nums">{fmt(price * qty)}</span></div>
      {err && <p className="text-sm text-rose-600">{err}</p>}
      <button onClick={() => submit(true)} disabled={left === 0} className="btn-primary w-full py-3">{t("Одоо захиалах")}</button>
      <button onClick={() => submit(false)} disabled={left === 0} className="btn-ghost w-full py-3">🛒 {t("Сагсанд нэмэх")}</button>
    </div>
  );
}
