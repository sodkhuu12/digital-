import type { Metadata } from "next";
import Link from "next/link";
import { RevenueChart } from "@/components/charts";
import { PageHeader } from "@/components/ui";
import { getT } from "@/i18n/server";
import { dashboardWindow, fmt, fmtDateTime } from "@/lib/data";
import { eachNight } from "@/lib/rates";
import { can } from "@/lib/permissions";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ExpensesPanel } from "./client";

export const metadata: Metadata = { title: "Reports" };

const monthShift = (m: string, n: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const user = await requireUser("reports.view");
  const t = await getT();
  const orgId = user.org.id;
  const sp = await searchParams;
  const { today } = dashboardWindow();
  const month = typeof sp.m === "string" && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : today.slice(0, 7);
  const start = `${month}-01`;
  const end = `${monthShift(month, 1)}-01`;
  const from = new Date(`${start}T00:00:00+08:00`);
  const to = new Date(`${end}T00:00:00+08:00`);
  const days = eachNight(start, end);

  const [rooms, stays, sales, folio, expenses, tickets, created] = await Promise.all([
    db.room.count({ where: { orgId } }),
    db.booking.findMany({ where: { orgId, roomId: { not: null }, status: { not: "Цуцалсан" }, checkIn: { lt: end }, checkOut: { gt: start } }, include: { folio: { where: { kind: "charge" } } } }),
    db.sale.findMany({ where: { orgId, createdAt: { gte: from, lt: to } }, select: { channel: true, method: true, total: true, createdAt: true } }),
    db.folioEntry.findMany({ where: { orgId, createdAt: { gte: from, lt: to }, kind: { in: ["payment", "refund"] }, NOT: { userName: "QPay" } } }),
    db.expense.findMany({ where: { orgId, date: { gte: start, lt: end } }, orderBy: { date: "desc" } }),
    db.maintenanceTicket.findMany({ where: { orgId, resolvedAt: { gte: from, lt: to }, cost: { gt: 0 } }, select: { cost: true } }),
    db.booking.findMany({ where: { orgId, createdAt: { gte: from, lt: to } }, select: { source: true, total: true, status: true } }),
  ]);

  // Өрөөний KPI: зарагдсан шөнө, өрөөний орлого (сарын доторх шөнөөр хуваарилна)
  let sold = 0;
  let roomRevenue = 0;
  for (const b of stays) {
    const all = eachNight(b.checkIn, b.checkOut);
    const inside = all.filter((d) => d >= start && d < end).length;
    const base = b.total - b.folio.reduce((a, f) => a + f.amount, 0);
    sold += inside;
    roomRevenue += all.length ? (base / all.length) * inside : 0;
  }
  const available = rooms * days.length;
  const occ = available ? sold / available : 0;
  const adr = sold ? roomRevenue / sold : 0;
  const revpar = available ? roomRevenue / available : 0;

  // Мөнгөн орлого (касс): POS + онлайн борлуулалт + PMS төлбөр
  const chart = days.map((date) => ({ date, label: date.slice(8), pos: 0, online: 0, pms: 0 }));
  const dayOf = (d: Date) => chart.find((x) => x.date === fmtDateTime(d.toISOString()).slice(0, 10));
  for (const s of sales) {
    if (s.method === "Өрөөнд бичих") continue;
    const d = dayOf(s.createdAt);
    if (!d) continue;
    if (s.channel === "POS") d.pos += s.total;
    else d.online += s.total;
  }
  for (const f of folio) {
    const d = dayOf(f.createdAt);
    if (d) d.pms += f.kind === "refund" ? -f.amount : f.amount;
  }
  const revenue = chart.reduce((a, d) => a + d.pos + d.online + d.pms, 0);
  const expenseTotal = expenses.reduce((a, e) => a + e.amount, 0) + tickets.reduce((a, k) => a + k.cost, 0);
  const byCat = new Map<string, number>();
  for (const e of expenses) byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amount);
  if (tickets.length) byCat.set("Засвар", (byCat.get("Засвар") ?? 0) + tickets.reduce((a, k) => a + k.cost, 0));
  const bySource = new Map<string, { n: number; v: number }>();
  for (const b of created) {
    if (b.status === "Цуцалсан") continue;
    const x = bySource.get(b.source) ?? { n: 0, v: 0 };
    bySource.set(b.source, { n: x.n + 1, v: x.v + b.total });
  }
  const sourceMax = Math.max(1, ...[...bySource.values()].map((x) => x.v));

  const kpis = [
    { k: t("Нийт орлого"), v: fmt(revenue), h: t("Касс: PMS + POS + онлайн") },
    { k: t("Зардал"), v: fmt(expenseTotal), h: t("Зардал + засвар") },
    { k: t("Цэвэр ашиг"), v: fmt(revenue - expenseTotal), h: revenue ? `${Math.round(((revenue - expenseTotal) / revenue) * 100)}% ${t("ашгийн хувь")}` : "—" },
    { k: t("Дүүргэлт"), v: `${Math.round(occ * 100)}%`, h: t("{s} / {a} өрөө-шөнө", { s: sold, a: available }) },
    { k: "ADR", v: fmt(adr), h: t("Дундаж өрөөний үнэ") },
    { k: "RevPAR", v: fmt(revpar), h: t("Боломжит өрөө тутмын орлого") },
  ];

  return (
    <div>
      <PageHeader eyebrow={t("Тайлан")} title={t("Тайлан, шинжилгээ")} subtitle={month}
        action={
          <div className="flex gap-2 print:hidden">
            <Link className="btn border border-slate-200 bg-surface px-3 hover:bg-slate-50" href={`/admin/reports?m=${monthShift(month, -1)}`}>← {monthShift(month, -1)}</Link>
            <Link className="btn border border-slate-200 bg-surface px-3 hover:bg-slate-50" href={`/admin/reports?m=${monthShift(month, 1)}`}>{monthShift(month, 1)} →</Link>
            <a className="btn-ghost" href={`/admin/reports/export?m=${month}`}>⬇ CSV</a>
          </div>
        } />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
        {kpis.map((x, i) => (
          <div key={x.k} className="card animate-fade-up p-4" style={{ animationDelay: `${i * 40}ms` }}>
            <p className="text-xs text-slate-500">{x.k}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-fg">{x.v}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">{x.h}</p>
          </div>
        ))}
      </div>
      <div className="card mb-6 animate-fade-up p-6"><RevenueChart days={chart} title="Өдрийн орлого" /></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card animate-fade-up p-6">
          <h2 className="mb-4 font-semibold text-fg">{t("Захиалгын суваг")}</h2>
          <div className="space-y-3">
            {[...bySource].sort((a, b) => b[1].v - a[1].v).map(([s, x]) => (
              <div key={s}>
                <div className="mb-1 flex justify-between text-sm"><span>{t(s)} <span className="text-slate-400">· {x.n}</span></span><span className="tabular-nums">{fmt(x.v)}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(x.v / sourceMax) * 100}%` }} /></div>
              </div>
            ))}
            {bySource.size === 0 && <p className="py-6 text-center text-sm text-slate-500">{t("Энэ сард захиалга алга")}</p>}
          </div>
          <h2 className="mb-3 mt-8 font-semibold text-fg">{t("Зардлын ангилал")}</h2>
          <div className="space-y-2 text-sm">
            {[...byCat].sort((a, b) => b[1] - a[1]).map(([c, v]) => <div key={c} className="flex justify-between"><span>{t(c)}</span><span className="tabular-nums">{fmt(v)}</span></div>)}
            {byCat.size === 0 && <p className="py-4 text-center text-slate-500">{t("Зардал бүртгэгдээгүй")}</p>}
          </div>
        </div>
        <ExpensesPanel
          canEdit={can(user.role, "expenses.manage")}
          today={today}
          expenses={expenses.map((e) => ({ id: e.id, date: e.date, category: e.category, description: e.description, amount: e.amount, userName: e.userName }))}
        />
      </div>
    </div>
  );
}
