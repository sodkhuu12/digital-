"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/prefs";
import { fmt } from "@/lib/data";

export type QPayPayment = {
  id: string;
  status: "PENDING" | "PAID" | "CANCELLED" | "EXPIRED";
  amount: number;
  qrImage: string;
  shortUrl: string;
  urls: { name: string; description?: string; logo?: string; link: string }[];
  expiresAt: string;
};

/**
 * QR + банкны апп-ын холбоос харуулж, `poll`-ийг 3 секунд тутам дуудна.
 * Төлбөр баталгаажвал onPaid, хугацаа дуусвал/цуцлагдвал onClosed.
 */
export function QPayPanel({
  payment: initial,
  poll,
  onPaid,
  onCancel,
  devPay,
}: {
  payment: QPayPayment;
  poll: (id: string) => Promise<QPayPayment | null>;
  onPaid: (p: QPayPayment) => void;
  onCancel: () => void;
  devPay?: () => Promise<void>;
}) {
  const t = useT();
  const [payment, setPayment] = useState(initial);
  const [left, setLeft] = useState(() => Math.max(0, Date.parse(initial.expiresAt) - Date.now()));
  const [checking, setChecking] = useState(false);
  const done = useRef(false);
  const cbs = useRef({ poll, onPaid });
  useEffect(() => {
    cbs.current = { poll, onPaid };
  });

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (stop || done.current) return;
      setChecking(true);
      try {
        const p = await cbs.current.poll(initial.id);
        if (stop || !p) return;
        setPayment(p);
        if (p.status === "PAID" && !done.current) {
          done.current = true;
          setTimeout(() => cbs.current.onPaid(p), 1400);
        }
      } catch {
        /* сүлжээний түр алдаа — дараагийн тикээр дахин шалгана */
      } finally {
        setChecking(false);
      }
    };
    const iv = setInterval(tick, 3000);
    const cd = setInterval(() => setLeft(Math.max(0, Date.parse(initial.expiresAt) - Date.now())), 1000);
    return () => {
      stop = true;
      clearInterval(iv);
      clearInterval(cd);
    };
  }, [initial.id, initial.expiresAt]);

  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");

  if (payment.status === "PAID")
    return (
      <div className="grid place-items-center py-8 text-center">
        <div className="relative">
          <span className="absolute inset-0 animate-ping-slow rounded-full bg-emerald-400/40" />
          <svg viewBox="0 0 52 52" className="relative size-20 animate-pop">
            <circle cx="26" cy="26" r="25" className="fill-emerald-500" />
            <path d="M15 27l7 7 15-16" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="48" className="animate-draw" />
          </svg>
        </div>
        <p className="mt-5 animate-fade-up text-lg font-semibold">{t("Төлбөр амжилттай")}</p>
        <p className="animate-fade-up text-sm text-slate-500 [animation-delay:80ms]">{t("{amount} QPay-ээр төлөгдлөө", { amount: fmt(payment.amount) })}</p>
      </div>
    );

  if (payment.status !== "PENDING" || left === 0)
    return (
      <div className="py-8 text-center">
        <p className="text-4xl">⌛</p>
        <p className="mt-3 font-semibold">{payment.status === "CANCELLED" ? t("Төлбөр цуцлагдлаа") : t("Нэхэмжлэхийн хугацаа дууслаа")}</p>
        <button onClick={onCancel} className="btn-ghost mt-5">{t("Буцах")}</button>
      </div>
    );

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <div className="relative shrink-0 rounded-2xl bg-white p-3 ring-1 ring-slate-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={payment.qrImage} alt={t("QPay QR код")} width={208} height={208} className="size-52 animate-scale-in rounded-lg" />
          <span className="absolute -right-2 -top-2 rounded-full bg-[#00a0e3] px-2 py-0.5 text-[11px] font-bold text-white shadow">QPay</span>
        </div>
        <div className="flex-1 text-center sm:text-left">
          <p className="text-sm text-slate-500">{t("Төлөх дүн")}</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{fmt(payment.amount)}</p>
          <ol className="mt-4 space-y-1.5 text-sm text-slate-600">
            <li>1. {t("Банкны апп эсвэл QPay-ээ нээнэ")}</li>
            <li>2. {t("QR кодыг уншуулна")}</li>
            <li>3. {t("Төлбөрөө баталгаажуулна")}</li>
          </ol>
          <div className="mt-4 flex items-center justify-center gap-2 text-sm sm:justify-start">
            <span className="relative flex size-2.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-brand-400" />
              <span className="relative size-2.5 rounded-full bg-brand-500" />
            </span>
            <span className="text-slate-600">{checking ? t("Шалгаж байна…") : t("Төлбөр хүлээж байна")}</span>
            <span className="ml-auto font-mono text-xs tabular-nums text-slate-500">{mm}:{ss}</span>
          </div>
        </div>
      </div>

      {payment.urls.length > 0 && (
        <div className="mt-6 sm:hidden">
          <p className="mb-2 text-xs font-medium text-slate-500">{t("Утаснаасаа банкны апп-аар шууд төлөх")}</p>
          <div className="grid grid-cols-4 gap-2">
            {payment.urls.slice(0, 12).map((u) => (
              <a key={u.name + u.link} href={u.link} className="flex flex-col items-center gap-1 rounded-xl p-2 text-center text-[10px] leading-tight text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">
                {u.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={u.logo} alt="" className="size-8 rounded-lg" />
                ) : (
                  <span className="grid size-8 place-items-center rounded-lg bg-slate-100">🏦</span>
                )}
                {u.description ?? u.name}
              </a>
            ))}
          </div>
        </div>
      )}
      {payment.shortUrl && (
        <a href={payment.shortUrl} target="_blank" rel="noreferrer" className="btn-ghost mt-4 w-full sm:hidden">{t("QPay-ээр нээх")}</a>
      )}

      <div className="mt-6 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <button onClick={onCancel} className="text-sm text-slate-500 transition hover:text-rose-600">{t("Цуцлах")}</button>
        {devPay && (
          <button onClick={() => devPay()} className="rounded-lg border border-dashed border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800" title={t("QPAY_MOCK=1 үед л харагдана")}>
            {t("Хөгжүүлэлт: төлсөнд тооцох")}
          </button>
        )}
      </div>
    </div>
  );
}
