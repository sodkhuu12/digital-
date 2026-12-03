"use client";

import { useState } from "react";
import { refundSale } from "@/app/actions/ops";
import { useT } from "@/components/prefs";
import { Badge, PageHeader, Stat } from "@/components/ui";
import { useAction } from "@/components/use-action";
import { fmt, fmtDateTime } from "@/lib/data";

type Sale = { id: string; number: number; channel: string; method: string; customer: string; total: number; createdAt: string; items: string; refunded: boolean; isRefund: boolean };

export function SalesClient({ sales, canRefund }: { sales: Sale[]; canRefund: boolean }) {
  const [channel, setChannel] = useState("Бүгд");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const refund = useAction();
  const t = useT();
  const list = sales.filter((s) => (channel === "Бүгд" || s.channel === channel) && (!from || s.createdAt.slice(0, 10) >= from) && (!to || s.createdAt.slice(0, 10) <= to));
  const sum = (c?: string) => list.filter((s) => !c || s.channel === c).reduce((a, s) => a + s.total, 0);

  const exportCsv = () => {
    const rows = [[t("Дугаар"), t("Суваг"), t("Огноо{_}", { _: "" }), t("Үйлчлүүлэгч"), t("Төлбөр"), t("Бараа"), t("Дүн")]];
    list.forEach((s) => rows.push([`S-${s.number}`, t(s.channel), s.createdAt, s.customer, t(s.method), s.items, String(s.total)]));
    const csv = "﻿" + rows.map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `borluulalt-${from || "all"}-${to || "all"}.csv`;
    a.click();
  };

  return (
    <>
      <PageHeader title={t("Борлуулалт")} subtitle={t("POS болон онлайн дэлгүүрийн бүх гүйлгээ")} action={<button onClick={exportCsv} className="btn-ghost">⬇ {t("CSV татах")}</button>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat icon="💳" label={t("Нийт (цэвэр)")} value={fmt(sum())} hint={t("{n} гүйлгээ", { n: list.length })} />
        <Stat icon="🧾" label="POS" value={fmt(sum("POS"))} />
        <Stat icon="🛍️" label={t("Онлайн")} value={fmt(sum("Онлайн"))} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {["Бүгд", "POS", "Онлайн"].map((c) => (
          <button key={c} onClick={() => setChannel(c)} className={`rounded-lg px-3 py-1.5 text-sm ${channel === c ? "bg-fg text-surface" : "text-slate-600 hover:bg-surface"}`}>{t(c)}</button>
        ))}
        <span className="ml-auto text-sm text-slate-500">{t("Огноо:")}</span>
        <input type="date" className="input w-auto py-1.5" value={from} onChange={(e) => setFrom(e.target.value)} aria-label={t("Эхлэх огноо")} />
        <span>—</span>
        <input type="date" className="input w-auto py-1.5" value={to} onChange={(e) => setTo(e.target.value)} aria-label={t("Дуусах огноо")} />
      </div>
      {refund.error && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{refund.error}</p>}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">{t("Дугаар")}</th><th className="px-4 py-3">{t("Огноо{_}", { _: "" })}</th><th className="px-4 py-3">{t("Бараа / Үйлчилгээ")}</th>
              <th className="px-4 py-3">{t("Үйлчлүүлэгч")}</th><th className="px-4 py-3">{t("Төлбөр")}</th><th className="px-4 py-3 text-right">{t("Дүн")}</th><th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((s) => (
              <tr key={s.id} className={s.isRefund ? "bg-rose-50/40" : ""}>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">S-{s.number} <Badge tone={s.channel === "POS" ? "green" : "violet"}>{t(s.channel)}</Badge></td>
                <td className="px-4 py-3 text-xs">{fmtDateTime(s.createdAt)}</td>
                <td className="px-4 py-3">{s.items}</td>
                <td className="px-4 py-3">{s.customer}</td>
                <td className="px-4 py-3">{t(s.method)}</td>
                <td className={`px-4 py-3 text-right font-semibold tabular-nums ${s.total < 0 ? "text-rose-600" : ""}`}>{fmt(s.total)}</td>
                <td className="px-4 py-3 text-right">
                  {s.refunded ? <Badge tone="red">{t("Буцаагдсан")}</Badge> : canRefund && !s.isRefund && (
                    <button disabled={refund.pending} onClick={() => confirm(t("S-{n} гүйлгээг буцаах уу?", { n: s.number })) && refund.exec(() => refundSale(s.id), undefined, t("S-{n} буцаагдлаа", { n: s.number }))} className="rounded-lg px-2 py-1 text-xs text-rose-600 hover:bg-rose-50">{t("Буцаах")}</button>
                  )}
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-500">{t("Гүйлгээ олдсонгүй{_}", { _: "" })}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
