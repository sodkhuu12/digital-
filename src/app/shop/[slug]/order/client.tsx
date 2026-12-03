"use client";

import { useState, useTransition, type FormEvent } from "react";
import { lookupOrder, type OrderView } from "@/app/actions/shop";
import { useT } from "@/components/prefs";
import { Badge, statusTone } from "@/components/ui";
import { fmt } from "@/lib/data";

export function OrderLookup({ slug, org }: { slug: string; org: { name: string; phone: string; checkInTime: string; checkOutTime: string } }) {
  const t = useT();
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [pending, start] = useTransition();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    start(async () => {
      const r = await lookupOrder(slug, number, phone);
      if (r.ok) setOrders(r.orders);
      else { setOrders(null); setError(r.error); }
    });
  };
  const total = orders?.reduce((a, o) => a + o.total, 0) ?? 0;
  const paid = orders?.reduce((a, o) => a + o.paid, 0) ?? 0;

  return (
    <div className="mx-auto max-w-xl animate-fade-up">
      <h1 className="text-3xl font-semibold tracking-tight">{t("Захиалга шалгах")}</h1>
      <p className="mt-1 text-sm text-slate-500">{t("Захиалгын дугаар (BK-…) болон захиалахдаа өгсөн утасны дугаараа оруулна уу.")}</p>
      <form onSubmit={submit} className="card mt-6 grid gap-3 p-5 sm:grid-cols-[1fr_1fr_auto] print:hidden">
        <input className="input" placeholder="BK-1024" value={number} onChange={(e) => setNumber(e.target.value)} required aria-label={t("Захиалгын дугаар")} />
        <input className="input" type="tel" placeholder={t("Утас")} value={phone} onChange={(e) => setPhone(e.target.value)} required aria-label={t("Утас")} />
        <button className="btn-primary" disabled={pending}>{pending ? "…" : t("Шалгах")}</button>
      </form>
      {error && <p className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      {orders && (
        <div className="card print-area mt-6 animate-fade-up overflow-hidden">
          <div className="bg-gradient-to-r from-brand-600 to-violet-600 p-5 text-white">
            <p className="text-xs uppercase tracking-wider text-white/70">{org.name}</p>
            <p className="mt-1 text-lg font-semibold">{orders[0].guest}</p>
          </div>
          <ul className="divide-y divide-slate-100">
            {orders.map((o) => (
              <li key={o.number} className="flex items-start justify-between gap-3 p-4 text-sm">
                <div>
                  <p className="font-mono text-xs text-slate-500">BK-{o.number}</p>
                  <p className="font-medium">{o.kind === "room" ? "🛏️" : "🧭"} {o.label}</p>
                  <p className="text-xs text-slate-500">{o.checkIn} → {o.checkOut} · {t("{n} хүн", { n: o.guests })}</p>
                </div>
                <div className="text-right"><Badge tone={statusTone[o.status]}>{t(o.status)}</Badge><p className="mt-1 tabular-nums">{fmt(o.total)}</p></div>
              </li>
            ))}
          </ul>
          <div className="space-y-1.5 border-t border-slate-100 p-4 text-sm">
            <p className="flex justify-between"><span className="text-slate-500">{t("Нийт")}</span><b className="tabular-nums">{fmt(total)}</b></p>
            <p className="flex justify-between"><span className="text-slate-500">{t("Төлсөн")}</span><b className="tabular-nums text-emerald-600">{fmt(paid)}</b></p>
            {total > paid && <p className="flex justify-between"><span className="text-slate-500">{t("Үлдэгдэл")}</span><b className="tabular-nums text-amber-600">{fmt(total - paid)}</b></p>}
            {orders.some((o) => o.kind === "room") && <p className="flex justify-between"><span className="text-slate-500">{t("Ирэх / гарах цаг")}</span><b>{org.checkInTime} / {org.checkOutTime}</b></p>}
            {org.phone && <p className="flex justify-between"><span className="text-slate-500">{t("Холбоо барих")}</span><a href={`tel:${org.phone.replace(/\s/g, "")}`} className="font-semibold text-brand-600">{org.phone}</a></p>}
          </div>
          <div className="border-t border-slate-100 p-4 print:hidden"><button onClick={() => window.print()} className="btn-ghost w-full">🖨 {t("Хэвлэх / PDF")}</button></div>
        </div>
      )}
    </div>
  );
}
