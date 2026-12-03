"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { cancelShopPayment, devMarkPaid, pollShopPayment, shopCheckout } from "@/app/actions/shop";
import { QPayPanel, type QPayPayment } from "@/components/qpay-panel";
import { useT } from "@/components/prefs";
import { Alert } from "@/components/ui";
import { fmt } from "@/lib/data";
import type { ShopTour } from "@/lib/server/shop";
import { useCart } from "@/lib/store";

type Form = { name: string; email: string; phone: string; country: string; note: string; agree: boolean };
type Step = { kind: "form" } | { kind: "pay"; payment: QPayPayment; bookings: number[]; mock: boolean } | { kind: "done"; amount: number; bookings: number[] };

const countries = ["Монгол", "БНХАУ", "ОХУ", "Япон", "Солонгос", "АНУ", "Герман", "Франц", "Их Британи", "Бусад"];

export function CheckoutClient({ slug, tours }: { slug: string; tours: ShopTour[] }) {
  const { lines, ready, clear } = useCart();
  const tr = useT();
  const [f, setF] = useState<Form>({ name: "", email: "", phone: "", country: "Монгол", note: "", agree: false });
  const [error, setError] = useState("");
  const [step, setStep] = useState<Step>({ kind: "form" });
  const [pending, start] = useTransition();
  const valid = lines.filter((l) => tours.some((t) => t.id === l.tourId));
  const total = valid.reduce((a, l) => a + (tours.find((t) => t.id === l.tourId)?.price ?? 0) * l.qty, 0);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!f.agree) return setError(tr("Үйлчилгээний нөхцөлийг зөвшөөрнө үү"));
    start(async () => {
      const r = await shopCheckout({ slug, lines: valid, ...f, agree: true });
      if (!r.ok) return setError(r.error);
      setStep({ kind: "pay", payment: r.payment, bookings: r.bookings, mock: r.mock });
    });
  };

  if (step.kind === "done")
    return (
      <div className="mx-auto max-w-lg animate-fade-up py-16 text-center">
        <div className="relative mx-auto grid size-20 place-items-center">
          <span className="absolute inset-0 animate-ping-slow rounded-full bg-emerald-300/40" />
          <svg viewBox="0 0 52 52" className="relative size-20 animate-pop"><circle cx="26" cy="26" r="25" className="fill-emerald-500" /><path d="M15 27l7 7 15-16" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="48" className="animate-draw" /></svg>
        </div>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">{tr("Захиалга баталгаажлаа!")}</h1>
        <p className="mt-2 text-slate-600">{tr("Аяллын мэдээллийг дараах хаяг руу илгээнэ:")} <b>{f.email}</b></p>
        <div className="card mt-8 divide-y divide-slate-100 text-left text-sm">
          <p className="flex justify-between p-4"><span className="text-slate-500">{tr("Захиалгын дугаар")}</span><b>{step.bookings.map((n) => `BK-${n}`).join(", ")}</b></p>
          <p className="flex justify-between p-4"><span className="text-slate-500">{tr("Төлсөн")}</span><b>{fmt(step.amount)} · QPay</b></p>
        </div>
        <Link href={`/shop/${slug}`} className="btn-ghost mt-8">{tr("Дэлгүүр рүү буцах")}</Link>
      </div>
    );

  if (step.kind === "pay")
    return (
      <div className="mx-auto max-w-xl animate-fade-up">
        <h1 className="text-2xl font-semibold tracking-tight">{tr("QPay-ээр төлөх")}</h1>
        <p className="mt-1 text-sm text-slate-500">{tr("Захиалга {ids} · суудлыг тань түр хадгалж байна", { ids: step.bookings.map((n) => `BK-${n}`).join(", ") })}</p>
        <div className="card mt-6 p-6">
          <QPayPanel
            payment={step.payment}
            poll={pollShopPayment}
            onPaid={(p) => {
              clear();
              setStep({ kind: "done", amount: p.amount, bookings: step.bookings });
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
  if (valid.length === 0)
    return (
      <div className="animate-fade-up py-20 text-center">
        <p className="text-5xl">🧳</p>
        <h1 className="mt-4 text-2xl font-semibold">{tr("Сагс хоосон байна")}</h1>
        <Link href={`/shop/${slug}`} className="btn-primary mt-6">{tr("Аялал үзэх")}</Link>
      </div>
    );

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="animate-fade-up space-y-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{tr("Захиалга баталгаажуулах")}</h1>
          <p className="mt-1 text-sm text-slate-500">{tr("2 алхам · 1 минут хүрэхгүй")}</p>
        </div>
        <section className="card space-y-4 p-6">
          <h2 className="flex items-center gap-2 font-semibold"><span className="grid size-6 place-items-center rounded-full bg-brand-600 text-xs text-white">1</span> {tr("Аялагчийн мэдээлэл")}</h2>
          <div><label className="label" htmlFor="name">{tr("Овог нэр")} *</label><input id="name" className="input" required autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="email">{tr("И-мэйл")} *</label><input id="email" type="email" className="input" required autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></div>
            <div><label className="label" htmlFor="phone">{tr("Утас")} *</label><input id="phone" type="tel" className="input" required autoComplete="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></div>
          </div>
          <div>
            <label className="label" htmlFor="country">{tr("Улс")}</label>
            <select id="country" className="input" value={f.country} onChange={(e) => set("country", e.target.value)}>{countries.map((c) => <option key={c} value={c}>{tr(c)}</option>)}</select>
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
            {tr("Үйлчилгээний нөхцөл, цуцлалтын бодлогыг зөвшөөрч байна")}
          </label>
        </section>
      </div>
      <aside className="card h-fit animate-fade-up p-6 [animation-delay:100ms] lg:sticky lg:top-24">
        <h2 className="font-semibold">{tr("Захиалгын хураангуй")}</h2>
        <ul className="my-4 space-y-3 text-sm">
          {valid.map((c) => {
            const t = tours.find((x) => x.id === c.tourId)!;
            return (
              <li key={`${c.tourId}-${c.date}`} className="flex gap-3">
                <span className={`grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-xl ${t.gradient}`}>{t.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{t.title}</span>
                  <span className="text-xs text-slate-500">{c.date} · {tr("{n} хүн", { n: c.qty })}</span>
                </span>
                <span className="tabular-nums">{fmt(t.price * c.qty)}</span>
              </li>
            );
          })}
        </ul>
        <div className="flex justify-between border-t border-slate-100 pt-4 text-lg font-semibold"><span>{tr("Нийт")}</span><span className="tabular-nums">{fmt(total)}</span></div>
        {error && <div className="mt-4"><Alert>{error}</Alert></div>}
        <button className="btn-primary mt-6 w-full py-3" disabled={pending}>
          {pending ? <><Spinner /> {tr("QR үүсгэж байна…")}</> : <>{tr("QPay-ээр төлөх")} · {fmt(total)}</>}
        </button>
        <p className="mt-3 text-center text-xs text-slate-400">🔒 {tr("Төлбөрийг QPay-ээр аюулгүй гүйцэтгэнэ")}</p>
      </aside>
    </form>
  );
}

function Spinner() {
  return <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />;
}
