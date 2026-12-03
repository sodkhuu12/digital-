"use client";

import { useMemo, useState } from "react";
import { posCancelQPay, posCheckout, posDevMarkPaid, posPollQPay, posStartQPay, type PosReceipt } from "@/app/actions/ops";
import { QPayPanel, type QPayPayment } from "@/components/qpay-panel";
import { useT } from "@/components/prefs";
import { useToast } from "@/components/toast";
import { Alert, EmptyState, Modal } from "@/components/ui";
import { useAction } from "@/components/use-action";
import { fmt, fmtDateTime } from "@/lib/data";

type Item = { id: string; name: string; price: number; category: string; emoji: string };
const methods = [
  { key: "Бэлэн", icon: "💵" },
  { key: "Карт", icon: "💳" },
  { key: "QPay", icon: "📱" },
  { key: "Өрөөнд бичих", icon: "🛏️" },
] as const;
type Method = (typeof methods)[number]["key"];

export function PosClient({ items, inHouse, vatRate, orgName }: { items: Item[]; inHouse: { id: string; label: string }[]; vatRate: number; orgName: string }) {
  const cats = ["Бүгд", ...new Set(items.map((i) => i.category))];
  const [cat, setCat] = useState("Бүгд");
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [discount, setDiscount] = useState(0);
  const [method, setMethod] = useState<Method>("Бэлэн");
  const [cash, setCash] = useState(0);
  const [bookingId, setBookingId] = useState("");
  const [customer, setCustomer] = useState("");
  const [receipt, setReceipt] = useState<PosReceipt | null>(null);
  const [qpay, setQpay] = useState<{ payment: QPayPayment; mock: boolean } | null>(null);
  const checkout = useAction();
  const toast = useToast();
  const t = useT();

  const lines = Object.entries(cart).map(([id, qty]) => ({ item: items.find((p) => p.id === id)!, qty })).filter((l) => l.item && l.qty > 0);
  const count = lines.reduce((a, l) => a + l.qty, 0);
  const subtotal = lines.reduce((a, l) => a + l.item.price * l.qty, 0);
  const discountAmt = Math.round((subtotal * discount) / 100);
  const vat = Math.round((subtotal - discountAmt) * vatRate);
  const total = subtotal - discountAmt + vat;

  const visible = useMemo(() => items.filter((p) => (cat === "Бүгд" || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase())), [items, cat, q]);
  const add = (id: string, d = 1) => setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + d) }));
  const reset = () => { setCart({}); setDiscount(0); setCash(0); setCustomer(""); setBookingId(""); };
  const payload = () => ({ lines: lines.map((l) => ({ itemId: l.item.id, qty: l.qty })), discountPct: discount, method, cash, bookingId: bookingId || undefined, customer });

  const submit = () => {
    if (method === "QPay")
      return checkout.exec(() => posStartQPay(payload()), (r) => r && setQpay(r));
    checkout.exec(() => posCheckout(payload()), (r) => {
      if (r) setReceipt(r);
      reset();
      toast(t("Гүйлгээ S-{n} амжилттай", { n: r?.number ?? "" }));
    });
  };

  const cancelQpay = async () => {
    if (!qpay) return;
    const id = qpay.payment.id;
    setQpay(null);
    await posCancelQPay(id);
    toast(t("QPay нэхэмжлэх цуцлагдлаа"), "info");
  };

  const poll = async (id: string) => {
    const r = await posPollQPay(id);
    if (!r.ok || !r.data) return null;
    if (r.data.receipt) setReceipt(r.data.receipt);
    return r.data.payment;
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
      <div className="min-w-0">
        <div className="mb-5 flex animate-fade-up flex-wrap items-center gap-3">
          <div className="mr-auto">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">{t("Касс")}</p>
            <h1 className="text-[26px] font-semibold tracking-tight">POS</h1>
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
            <input className="input w-64 pl-8" placeholder={t("Бүтээгдэхүүн хайх")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="mb-5 flex animate-fade-up gap-2 overflow-x-auto pb-1 [animation-delay:60ms]">
          {cats.map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${cat === c ? "bg-fg text-surface shadow-sm" : "bg-surface text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300"}`}>{t(c)}</button>
          ))}
        </div>
        {items.length === 0 ? (
          <EmptyState icon="🧾" title={t("POS бараа бүртгэгдээгүй")} text={t("Админ “Аялал, бараа” хэсгээс бараа үйлчилгээ нэмнэ.")} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
            {visible.map((p, i) => (
              <button
                key={p.id}
                onClick={() => add(p.id)}
                style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}
                className={`card card-hover group relative animate-fade-up p-4 text-left active:scale-[0.97] ${cart[p.id] ? "border-brand-300 ring-2 ring-brand-100" : ""}`}
              >
                {cart[p.id] > 0 && <span key={cart[p.id]} className="absolute right-3 top-3 grid size-6 animate-pop place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">{cart[p.id]}</span>}
                <span className="grid size-12 place-items-center rounded-xl bg-slate-50 text-2xl transition group-hover:scale-110">{p.emoji}</span>
                <p className="mt-3 text-sm font-medium leading-tight">{p.name}</p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-brand-600">{fmt(p.price)}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="card flex animate-slide-in flex-col p-5 xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)]">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{t("Захиалга{_}", { _: "" })} {count > 0 && <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{count}</span>}</h2>
          {lines.length > 0 && <button type="button" onClick={() => setCart({})} className="text-xs text-slate-400 transition hover:text-rose-600">{t("Цэвэрлэх")}</button>}
        </div>
        <ul className="my-4 min-h-28 flex-1 space-y-2 overflow-y-auto">
          {lines.length === 0 && <li className="grid h-28 place-items-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400">{t("Бүтээгдэхүүн дээр дарж нэмнэ")}</li>}
          {lines.map(({ item, qty }) => (
            <li key={item.id} className="flex animate-slide-in items-center gap-3 rounded-xl bg-slate-50 p-2.5">
              <span className="text-xl">{item.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.name}</p>
                <p className="text-xs tabular-nums text-slate-500">{fmt(item.price)}</p>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => add(item.id, -1)} className="size-7 rounded-lg bg-surface ring-1 ring-slate-200 transition hover:ring-slate-300 active:scale-90" aria-label={t("Хасах")}>−</button>
                <span className="w-6 text-center text-sm tabular-nums">{qty}</span>
                <button type="button" onClick={() => add(item.id, 1)} className="size-7 rounded-lg bg-surface ring-1 ring-slate-200 transition hover:ring-slate-300 active:scale-90" aria-label={t("Нэмэх")}>+</button>
              </div>
              <span className="w-20 text-right text-sm font-semibold tabular-nums">{fmt(item.price * qty)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">{t("Хөнгөлөлт %")}</label><input type="number" min={0} max={100} className="input" value={discount} onChange={(e) => setDiscount(Math.min(100, Math.max(0, Number(e.target.value))))} /></div>
            <div><label className="label">{t("Үйлчлүүлэгч")}</label><input className="input" placeholder={t("Зочин")} value={customer} onChange={(e) => setCustomer(e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-100 p-1">
            {methods.map((m) => (
              <button type="button" key={m.key} onClick={() => setMethod(m.key)} className={`flex flex-col items-center gap-0.5 rounded-lg px-1 py-2 text-[11px] font-medium transition ${method === m.key ? "bg-surface text-fg shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
                <span className="text-base">{m.icon}</span>{t(m.key)}
              </button>
            ))}
          </div>
          {method === "Бэлэн" && (
            <div className="animate-fade-in">
              <label className="label">{t("Өгсөн бэлэн мөнгө")}</label>
              <input type="number" min={0} step={500} className="input" value={cash || ""} onChange={(e) => setCash(Number(e.target.value))} />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[total, 10000, 20000, 50000].filter((v, i, a) => v > 0 && a.indexOf(v) === i).map((v) => (
                  <button type="button" key={v} onClick={() => setCash(v)} className="rounded-lg bg-slate-100 px-2 py-1 text-xs tabular-nums text-slate-600 hover:bg-slate-200">{fmt(v)}</button>
                ))}
              </div>
              {cash >= total && total > 0 && <p className="mt-2 text-sm text-emerald-700">{t("Хариулт:")} <b className="tabular-nums">{fmt(cash - total)}</b></p>}
            </div>
          )}
          {method === "Өрөөнд бичих" && (
            <div className="animate-fade-in">
              <label className="label">{t("Буудалласан зочин")}</label>
              <select className="input" value={bookingId} onChange={(e) => setBookingId(e.target.value)}>
                <option value="">{t("— Сонгох —")}</option>
                {inHouse.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
              </select>
              {inHouse.length === 0 && <p className="mt-1 text-xs text-slate-500">{t("Одоогоор буудалласан зочин алга.")}</p>}
            </div>
          )}
          {method === "QPay" && <p className="animate-fade-in rounded-xl bg-[#00a0e3]/10 p-3 text-xs text-slate-600">{t("Батлахад QPay QR үүсэж, үйлчлүүлэгч банкны апп-аараа уншуулна. Төлбөр орж ирмэгц автоматаар баталгаажна.")}</p>}
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between text-slate-500"><dt>{t("Дүн")}</dt><dd className="tabular-nums">{fmt(subtotal)}</dd></div>
            {discountAmt > 0 && <div className="flex justify-between text-rose-600"><dt>{t("Хөнгөлөлт")}</dt><dd className="tabular-nums">−{fmt(discountAmt)}</dd></div>}
            <div className="flex justify-between text-slate-500"><dt>{t("НӨАТ {n}%", { n: Math.round(vatRate * 100) })}</dt><dd className="tabular-nums">{fmt(vat)}</dd></div>
            <div className="flex justify-between pt-1 text-xl font-semibold"><dt>{t("Нийт")}</dt><dd className="tabular-nums">{fmt(total)}</dd></div>
          </dl>
          {checkout.error && <Alert>{checkout.error}</Alert>}
          <button className="btn-primary w-full py-3.5 text-base" disabled={!lines.length || checkout.pending}>
            {checkout.pending ? t("Боловсруулж байна…") : method === "QPay" ? t("QR үүсгэх · {amount}", { amount: fmt(total) }) : t("Төлбөр батлах · {amount}", { amount: fmt(total) })}
          </button>
        </div>
      </form>

      <Modal open={!!qpay} onClose={cancelQpay} title={t("QPay төлбөр")} size="lg">
        {qpay && (
          <QPayPanel
            payment={qpay.payment}
            poll={poll}
            onPaid={() => { setQpay(null); reset(); toast(t("QPay төлбөр орж ирлээ")); }}
            onCancel={cancelQpay}
            devPay={qpay.mock ? async () => { await posDevMarkPaid(qpay.payment.id); } : undefined}
          />
        )}
      </Modal>

      <Modal open={!!receipt && !qpay} onClose={() => setReceipt(null)} title={t("Гүйлгээ амжилттай")}>
        {receipt && (
          <div>
            <div className="print-area rounded-xl bg-slate-50 p-5 font-mono text-[13px]">
              <p className="text-center font-sans font-semibold">{orgName}</p>
              <p className="text-center text-xs text-slate-500">S-{receipt.number} · {fmtDateTime(receipt.createdAt)}</p>
              <p className="text-center text-xs text-slate-500">{t("Кассчин: {name}", { name: receipt.cashier })}</p>
              <div className="my-3 space-y-0.5 border-y border-dashed border-slate-300 py-3">
                {receipt.items.map((i) => <div key={i.name} className="flex justify-between gap-2"><span>{i.qty} × {i.name}</span><span>{fmt(i.qty * i.price)}</span></div>)}
              </div>
              {receipt.discount > 0 && <div className="flex justify-between"><span>{t("Хөнгөлөлт")}</span><span>−{fmt(receipt.discount)}</span></div>}
              <div className="flex justify-between"><span>{t("НӨАТ")}</span><span>{fmt(receipt.vat)}</span></div>
              <div className="mt-1 flex justify-between text-base font-bold"><span>{t("НИЙТ")}</span><span>{fmt(receipt.total)}</span></div>
              {receipt.change > 0 && <div className="flex justify-between"><span>{t("Хариулт")}</span><span>{fmt(receipt.change)}</span></div>}
              <p className="mt-2 text-xs text-slate-500">{t("Төлбөр: {method} · {customer}", { method: t(receipt.method), customer: receipt.customer })}</p>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => window.print()} className="btn-ghost flex-1">{t("Хэвлэх")}</button>
              <button onClick={() => setReceipt(null)} className="btn-primary flex-1">{t("Шинэ гүйлгээ")}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
