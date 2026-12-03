"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/components/prefs";
import { fmt } from "@/lib/data";
import { useCart } from "@/lib/store";

export function AddToCart({ slug, tourId, price, seats }: { slug: string; tourId: string; price: number; seats: number }) {
  const { add } = useCart();
  const t = useT();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [date, setDate] = useState("");
  const [err, setErr] = useState("");

  const submit = (go: boolean) => {
    if (!date) return setErr(t("Аяллын огноо сонгоно уу."));
    if (date < new Date().toISOString().slice(0, 10)) return setErr(t("Өнгөрсөн огноо сонгох боломжгүй."));
    add(tourId, qty, date);
    router.push(`/shop/${slug}/${go ? "checkout" : "cart"}`);
  };

  return (
    <div className="mt-6 space-y-4">
      <div>
        <label className="label" htmlFor="date">{t("Эхлэх огноо")}</label>
        <input id="date" type="date" className="input" value={date} onChange={(e) => { setDate(e.target.value); setErr(""); }} />
      </div>
      <div>
        <label className="label">{t("Хүний тоо")}</label>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="btn-ghost size-10 p-0">−</button>
          <span className="w-10 text-center font-semibold tabular-nums">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(seats, q + 1))} className="btn-ghost size-10 p-0">+</button>
        </div>
      </div>
      <div className="flex justify-between border-t border-slate-100 pt-4 font-semibold"><span>{t("Нийт")}</span><span className="tabular-nums">{fmt(price * qty)}</span></div>
      {err && <p className="text-sm text-rose-600">{err}</p>}
      <button onClick={() => submit(true)} className="btn-primary w-full py-3">{t("Одоо захиалах")}</button>
      <button onClick={() => submit(false)} className="btn-ghost w-full py-3">🛒 {t("Сагсанд нэмэх")}</button>
    </div>
  );
}
