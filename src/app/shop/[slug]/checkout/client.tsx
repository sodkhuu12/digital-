"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { cancelShopPayment, devMarkPaid, pollShopPayment, shopCheckout, type ShopLine } from "@/app/actions/shop";
import { QPayPanel, type QPayPayment } from "@/components/qpay-panel";
import { useT } from "@/components/prefs";
import { Alert } from "@/components/ui";
import { fmt } from "@/lib/data";
import type { ShopTour } from "@/lib/server/shop";
import { useCart } from "@/lib/store";
import { LineThumb, PromoField, Totals, useCartView, type LineView } from "../cart-lines";

type Org = { name: string; slug: string; phone: string; email: string; address: string; checkInTime: string; checkOutTime: string };
type Form = { name: string; email: string; phone: string; country: string; arrival: string; note: string; agree: boolean };
type Step =
  | { kind: "form" }
  | { kind: "pay"; payment: QPayPayment; bookings: number[]; mock: boolean; items: LineView[] }
  | { kind: "done"; amount: number; bookings: number[]; items: LineView[] };

const countries = ["Монгол", "БНХАУ", "ОХУ", "Япон", "Солонгос", "АНУ", "Герман", "Франц", "Их Британи", "Австрали", "Бусад"];
const arrivals = ["", "08:00–12:00", "12:00–16:00", "16:00–20:00", "20:00–24:00"];

export function CheckoutClient({ org, tours }: { org: Org; tours: ShopTour[] }) {
  const { clear, promo } = useCart();
  const tr = useT();
  const slug = org.slug;
  const { views, subtotal, discount, total, ready } = useCartView(tours, slug);
  const [f, setF] = useState<Form>({ name: "", email: "", phone: "", country: "Монгол", arrival: "", note: "", agree: false });
  const [error, setError] = useState("");
  const [step, setStep] = useState<Step>({ kind: "form" });
  const [pending, start] = useTransition();
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const hasRoom = views.some((v) => v.line.kind === "room");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!f.agree) return setError(tr("Үйлчилгээний нөхцөлийг зөвшөөрнө үү"));
    const lines: ShopLine[] = views.map(({ line: l }) =>
      l.kind === "tour"
        ? { kind: "tour", tourId: l.tourId, qty: l.qty, date: l.date }
        : { kind: "room", property: l.property, type: l.type, checkIn: l.checkIn, checkOut: l.checkOut, rooms: l.rooms, guests: l.guests },
    );
    start(async () => {
      const r = await shopCheckout({ slug, lines, ...f, promo: promo?.code ?? "", agree: true });
      if (!r.ok) return setError(r.error);
      setStep({ kind: "pay", payment: r.payment, bookings: r.bookings, mock: r.mock, items: views });
    });
  };

  if (step.kind === "done")
    return (
      <div className="mx-auto max-w-xl animate-fade-up py-10">
        <div className="text-center print:hidden">
          <div className="relative mx-auto grid size-20 place-items-center">
            <span className="absolute inset-0 animate-ping-slow rounded-full bg-emerald-300/40" />
            <svg viewBox="0 0 52 52" className="relative size-20 animate-pop"><circle cx="26" cy="26" r="25" className="fill-emerald-500" /><path d="M15 27l7 7 15-16" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="48" className="animate-draw" /></svg>
          </div>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">{tr("Захиалга баталгаажлаа!")}</h1>
          <p className="mt-2 text-slate-600">{tr("Баталгаажуулах хуудсаа хадгалж эсвэл хэвлэж аваарай.")}</p>
        </div>
        <div className="card print-area mt-8 overflow-hidden">
          <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-brand-600 to-violet-600 p-5 text-white">
            <div>
              <p className="text-xs uppercase tracking-wider text-white/70">{tr("Захиалгын баталгаа")}</p>
              <p className="mt-1 text-lg font-semibold">{org.name}</p>
            </div>
            <p className="text-right font-mono text-sm">{step.bookings.map((n) => `BK-${n}`).join("\n")}</p>
          </div>
          <ul className="divide-y divide-slate-100 text-sm">
            {step.items.map((v) => (
              <li key={v.id} className="flex items-center gap-3 p-4">
                <LineThumb v={v} size="size-10 text-xl" />
                <div className="min-w-0 flex-1"><p className="font-medium">{v.title}</p><p className="text-xs text-slate-500">{v.sub}</p></div>
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-slate-100 p-4 text-sm">
            <p className="flex justify-between"><span className="text-slate-500">{tr("Зочин")}</span><b>{f.name}</b></p>
            <p className="flex justify-between"><span className="text-slate-500">{tr("Төлсөн")}</span><b>{fmt(step.amount)} · QPay</b></p>
            {step.items.some((v) => v.line.kind === "room") && (
              <p className="flex justify-between"><span className="text-slate-500">{tr("Ирэх / гарах цаг")}</span><b>{org.checkInTime} / {org.checkOutTime}</b></p>
            )}
            {(org.phone || org.address) && <p className="flex justify-between gap-4"><span className="text-slate-500">{tr("Холбоо барих")}</span><b className="text-right">{[org.phone, org.address].filter(Boolean).join(" · ")}</b></p>}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-2 print:hidden">
          <button onClick={() => window.print()} className="btn-primary">🖨 {tr("Хэвлэх / PDF")}</button>
          <Link href={`/shop/${slug}/order`} className="btn-ghost">{tr("Захиалга шалгах")}</Link>
          <Link href={`/shop/${slug}`} className="btn-ghost">{tr("Дэлгүүр рүү буцах")}</Link>
        </div>
      </div>
    );

  if (step.kind === "pay")
    return (
      <div className="mx-auto max-w-xl animate-fade-up">
        <h1 className="text-2xl font-semibold tracking-tight">{tr("QPay-ээр төлөх")}</h1>
        <p className="mt-1 text-sm text-slate-500">{tr("Захиалга {ids} · өрөө, суудлыг тань 20 минут хадгална", { ids: step.bookings.map((n) => `BK-${n}`).join(", ") })}</p>
        <div className="card mt-6 p-6">
          <QPayPanel
            payment={step.payment}
            poll={pollShopPayment}
            onPaid={(p) => {
              clear();
              setStep({ kind: "done", amount: p.amount, bookings: step.bookings, items: step.items });
            }}
            onCancel={async () => {
              await cancelShopPayment(step.payment.id);
              setStep({ kind: "form" });
            }}
            devPay={step.mock ? () => devMarkPaid(step.payment.id) : undefined}
          />
        </div>
      </div>
    );

  if (!ready) return <div className="skeleton h-96" />;
  if (views.length === 0)
    return (
      <div className="animate-fade-up py-20 text-center">
        <p className="text-5xl">🧳</p>
        <h1 className="mt-4 text-2xl font-semibold">{tr("Сагс хоосон байна")}</h1>
        <Link href={`/shop/${slug}`} className="btn-primary mt-6">{tr("Дэлгүүр рүү буцах")}</Link>
      </div>
    );

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="animate-fade-up space-y-6">
        <div>
          <ol className="mb-4 flex items-center gap-2 text-xs text-slate-500">
            <li className="text-emerald-600">✓ {tr("Сагс")}</li><li>—</li><li className="font-semibold text-fg">2. {tr("Мэдээлэл")}</li><li>—</li><li>3. {tr("Төлбөр")}</li>
          </ol>
          <h1 className="text-3xl font-semibold tracking-tight">{tr("Захиалга баталгаажуулах")}</h1>
          <p className="mt-1 text-sm text-slate-500">{tr("1 минут хүрэхгүй · бүртгэл шаардахгүй")}</p>
        </div>
        <section className="card space-y-4 p-6">
          <h2 className="flex items-center gap-2 font-semibold"><span className="grid size-6 place-items-center rounded-full bg-brand-600 text-xs text-white">1</span> {tr("Зочны мэдээлэл")}</h2>
          <div><label className="label" htmlFor="name">{tr("Овог нэр")} *</label><input id="name" className="input" required autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="email">{tr("И-мэйл")} *</label><input id="email" type="email" className="input" required autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></div>
            <div><label className="label" htmlFor="phone">{tr("Утас")} *</label><input id="phone" type="tel" className="input" required autoComplete="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+976 9911 2233" /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="country">{tr("Улс")}</label>
              <select id="country" className="input" value={f.country} onChange={(e) => set("country", e.target.value)}>{countries.map((c) => <option key={c} value={c}>{tr(c)}</option>)}</select>
            </div>
            {hasRoom && (
              <div>
                <label className="label" htmlFor="arrival">{tr("Ойролцоогоор ирэх цаг")}</label>
                <select id="arrival" className="input" value={f.arrival} onChange={(e) => set("arrival", e.target.value)}>{arrivals.map((a) => <option key={a} value={a}>{a || tr("— Мэдэхгүй —")}</option>)}</select>
              </div>
            )}
          </div>
          <div><label className="label" htmlFor="note">{tr("Нэмэлт хүсэлт")}</label><textarea id="note" className="input min-h-20" value={f.note} onChange={(e) => set("note", e.target.value)} placeholder={tr("Хоолны онцлог, тээвэр, тусгай хэрэгцээ…")} /></div>
        </section>
        <section className="card space-y-4 p-6">
          <h2 className="flex items-center gap-2 font-semibold"><span className="grid size-6 place-items-center rounded-full bg-brand-600 text-xs text-white">2</span> {tr("Төлбөр")}</h2>
          <div className="flex items-center gap-4 rounded-xl bg-gradient-to-r from-[#00a0e3]/10 to-transparent p-4 ring-1 ring-[#00a0e3]/30">
            <span className="grid size-11 place-items-center rounded-xl bg-[#00a0e3] text-sm font-bold text-white">QPay</span>
            <div className="text-sm">
              <p className="font-semibold">{tr("QPay — бүх банкны апп")}</p>
              <p className="text-slate-500">{tr("Хаан, Голомт, ХХБ, Төрийн банк, Хас, Капитрон…")}</p>
            </div>
          </div>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input type="checkbox" checked={f.agree} onChange={(e) => set("agree", e.target.checked)} className="mt-0.5 size-4 accent-brand-600" />
            <span>{tr("Би")} <Link href="/terms" target="_blank" className="text-brand-600 underline">{tr("үйлчилгээний нөхцөл")}</Link>, <Link href="/privacy" target="_blank" className="text-brand-600 underline">{tr("нууцлалын бодлого")}</Link>{tr("-ыг зөвшөөрч байна")}</span>
          </label>
        </section>
      </div>
      <aside className="card h-fit animate-fade-up space-y-4 p-6 [animation-delay:100ms] lg:sticky lg:top-24">
        <h2 className="font-semibold">{tr("Захиалгын хураангуй")}</h2>
        <ul className="space-y-3 text-sm">
          {views.map((v) => (
            <li key={v.id} className="flex gap-3">
              <LineThumb v={v} size="size-11 text-xl" />
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{v.title}</span><span className="text-xs text-slate-500">{v.sub}</span></span>
              <span className="tabular-nums">{fmt(v.price)}</span>
            </li>
          ))}
        </ul>
        <PromoField slug={slug} />
        <Totals subtotal={subtotal} discount={discount} total={total} />
        {error && <Alert>{error}</Alert>}
        <button className="btn-primary w-full py-3" disabled={pending}>
          {pending ? <><span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> {tr("QR үүсгэж байна…")}</> : <>{tr("QPay-ээр төлөх")} · {fmt(total)}</>}
        </button>
        <p className="text-center text-xs text-slate-400">🔒 {tr("Төлбөрийг QPay-ээр аюулгүй гүйцэтгэнэ")}</p>
      </aside>
    </form>
  );
}
