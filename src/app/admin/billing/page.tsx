import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/i18n/server";
import { dashboardWindow, fmt, fmtDateTime } from "@/lib/data";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { Badge, PageHeader, statusTone } from "@/components/ui";

export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage() {
  const user = await requireUser("folio.manage");
  const t = await getT();
  const orgId = user.org.id;
  const { today } = dashboardWindow();
  const dayStart = new Date(`${today}T00:00:00+08:00`);
  const [open, folio, qpay] = await Promise.all([
    db.booking.findMany({ where: { orgId, status: { not: "Цуцалсан" } }, include: { room: true, tour: true }, orderBy: { checkIn: "asc" } }),
    db.folioEntry.findMany({ where: { orgId }, include: { booking: { select: { number: true, guest: true } } }, orderBy: { createdAt: "desc" }, take: 40 }),
    db.payment.findMany({ where: { orgId }, orderBy: { createdAt: "desc" }, take: 15 }),
  ]);
  const cancelledWithCredit = await db.booking.findMany({ where: { orgId, status: "Цуцалсан" }, select: { id: true, number: true, guest: true, total: true, paid: true } });
  const due = open.filter((b) => b.total > b.paid);
  const refunds = [...open, ...cancelledWithCredit].filter((b) => b.paid > b.total);
  const todays = await db.folioEntry.findMany({ where: { orgId, createdAt: { gte: dayStart }, kind: { in: ["payment", "refund"] } } });
  const byMethod = new Map<string, number>();
  for (const f of todays) byMethod.set(f.method || "—", (byMethod.get(f.method || "—") ?? 0) + (f.kind === "refund" ? -f.amount : f.amount));

  const stats = [
    { k: t("Нийт авлага"), v: fmt(due.reduce((a, b) => a + b.total - b.paid, 0)), c: "text-amber-600" },
    { k: t("Буцаах дүн"), v: fmt(refunds.reduce((a, b) => a + b.paid - b.total, 0)), c: "text-rose-600" },
    { k: t("Өнөөдрийн орлого"), v: fmt(todays.reduce((a, f) => a + (f.kind === "refund" ? -f.amount : f.amount), 0)), c: "text-emerald-600" },
    { k: t("QPay хүлээгдэж буй"), v: String(qpay.filter((p) => p.status === "PENDING").length), c: "text-brand-600" },
  ];

  return (
    <div>
      <PageHeader eyebrow={t("Санхүү")} title={t("Нэхэмжлэх, төлбөр")} subtitle={t("Зочдын тооцоо, урьдчилгаа, буцаалт, QPay")} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, i) => <div key={s.k} className="card animate-fade-up p-4" style={{ animationDelay: `${i * 40}ms` }}><p className="text-xs text-slate-500">{s.k}</p><p className={`mt-1 text-2xl font-semibold tabular-nums ${s.c}`}>{s.v}</p></div>)}
      </div>
      {byMethod.size > 0 && (
        <div className="card mb-6 flex flex-wrap gap-6 animate-fade-up p-4 text-sm">
          <span className="text-slate-500">{t("Өнөөдөр төлбөрийн хэлбэрээр")}:</span>
          {[...byMethod].map(([m, v]) => <span key={m}><b>{t(m)}</b> {fmt(v)}</span>)}
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card animate-fade-up overflow-x-auto p-0">
          <h2 className="px-5 py-4 font-semibold text-fg">{t("Үлдэгдэлтэй захиалга")} <span className="text-slate-400">({due.length})</span></h2>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100 border-t border-slate-100">
              {due.slice(0, 50).map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3"><Link href={`/admin/bookings/${b.id}`} className="font-medium hover:text-brand-600 hover:underline">{b.guest}</Link><p className="text-xs text-slate-500">BK-{b.number} · {b.room ? t("Өрөө {n}", { n: b.room.number }) : b.tour?.title} · {b.checkIn}</p></td>
                  <td className="px-5 py-3"><Badge tone={statusTone[b.status]}>{t(b.status)}</Badge></td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums text-amber-600">{fmt(b.total - b.paid)}</td>
                </tr>
              ))}
              {due.length === 0 && <tr><td className="px-5 py-10 text-center text-slate-500">{t("Авлага алга 🎉")}</td></tr>}
            </tbody>
          </table>
          {refunds.length > 0 && (
            <div className="border-t border-slate-100 px-5 py-4">
              <p className="mb-2 text-xs font-semibold uppercase text-rose-600">{t("Буцаах ёстой")}</p>
              {refunds.map((b) => <Link key={b.id} href={`/admin/bookings/${b.id}`} className="flex justify-between py-1 text-sm hover:underline"><span>BK-{b.number} · {b.guest}</span><span className="tabular-nums text-rose-600">{fmt(b.paid - b.total)}</span></Link>)}
            </div>
          )}
        </div>
        <div className="space-y-6">
          <div className="card animate-fade-up overflow-x-auto p-0">
            <h2 className="px-5 py-4 font-semibold text-fg">{t("Сүүлийн гүйлгээ")}</h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100 border-t border-slate-100">
                {folio.map((f) => (
                  <tr key={f.id}>
                    <td className="px-5 py-2.5 text-xs text-slate-500">{fmtDateTime(f.createdAt.toISOString()).slice(5)}</td>
                    <td className="px-5 py-2.5"><Link href={`/admin/bookings/${f.bookingId}`} className="hover:underline">BK-{f.booking.number}</Link> <span className="text-slate-500">· {t(f.description)}</span></td>
                    <td className="px-5 py-2.5 text-xs">{t(f.method) || (f.kind === "charge" ? t("Нэмэлт") : "")}</td>
                    <td className={`px-5 py-2.5 text-right tabular-nums ${f.kind === "payment" ? "text-emerald-600" : f.kind === "refund" ? "text-rose-600" : ""}`}>{f.kind === "refund" ? "−" : f.kind === "payment" ? "+" : ""}{fmt(f.amount)}</td>
                  </tr>
                ))}
                {folio.length === 0 && <tr><td className="px-5 py-10 text-center text-slate-500">{t("Гүйлгээ алга")}</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="card animate-fade-up overflow-x-auto p-0">
            <h2 className="px-5 py-4 font-semibold text-fg">QPay</h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100 border-t border-slate-100">
                {qpay.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-2.5 text-xs text-slate-500">{fmtDateTime(p.createdAt.toISOString()).slice(5)}</td>
                    <td className="px-5 py-2.5">{p.purpose === "shop" ? t("Онлайн") : "POS"}</td>
                    <td className="px-5 py-2.5"><Badge tone={p.status === "PAID" ? "green" : p.status === "PENDING" ? "amber" : "slate"}>{p.status}</Badge></td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{fmt(p.amount)}</td>
                  </tr>
                ))}
                {qpay.length === 0 && <tr><td className="px-5 py-10 text-center text-slate-500">{t("QPay гүйлгээ алга")}</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
