import Link from "next/link";
import { Donut, RevenueChart } from "@/components/charts";
import { CountUp } from "@/components/motion";
import { getT } from "@/i18n/server";
import { Alert, Badge, PageHeader, Stat, statusTone } from "@/components/ui";
import { dashboardWindow, fmt, fmtDateTime } from "@/lib/data";
import { can, roleLabel } from "@/lib/permissions";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Хянах самбар") };
}

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const user = await requireUser("dashboard.view");
  const t = await getT();
  const { denied } = await searchParams;
  const orgId = user.org.id;
  const finance = can(user.role, "finance.view");

  const { today, weekAgo, days } = dashboardWindow();

  const [rooms, bookings, sales, pendingQpay, openTickets, stock, newToday] = await Promise.all([
    db.room.findMany({ where: { orgId } }),
    db.booking.findMany({ where: { orgId }, orderBy: { createdAt: "desc" }, include: { room: true, tour: true } }),
    finance ? db.sale.findMany({ where: { orgId }, orderBy: { createdAt: "desc" }, include: { items: true } }) : Promise.resolve([]),
    finance ? db.payment.count({ where: { orgId, status: "PENDING" } }) : Promise.resolve(0),
    db.maintenanceTicket.count({ where: { orgId, status: { not: "Дууссан" } } }),
    db.inventoryItem.findMany({ where: { orgId }, select: { qty: true, minQty: true } }),
    db.booking.count({ where: { orgId, createdAt: { gte: new Date(`${today}T00:00:00+08:00`) } } }),
  ]);
  const lowStock = stock.filter((i) => i.qty <= i.minQty).length;
  const free = rooms.filter((r) => r.status === "Сул").length;
  const dirty = rooms.filter((r) => r.hkStatus !== "Цэвэр").length;

  const occupied = rooms.filter((r) => r.status === "Захиалгатай").length;
  const occupancy = rooms.length ? Math.round((occupied / rooms.length) * 100) : 0;
  const active = bookings.filter((b) => b.status !== "Цуцалсан");
  const arrivals = bookings.filter((b) => b.checkIn === today && ["Баталгаажсан", "Хүлээгдэж буй"].includes(b.status));
  const departures = bookings.filter((b) => b.checkOut === today && b.status === "Буудалласан");
  const outstanding = active.reduce((a, b) => a + Math.max(0, b.total - b.paid), 0);

  // 7 хоногийн орлого (Улаанбаатарын цагаар)
  for (const s of sales) {
    if (s.createdAt < weekAgo) continue;
    const d = days.find((x) => x.date === fmtDateTime(s.createdAt.toISOString()).slice(0, 10));
    if (!d || s.method === "Өрөөнд бичих") continue;
    if (s.channel === "POS") d.pos += s.total;
    else d.online += s.total;
  }
  for (const b of active) {
    if (b.source === "Онлайн дэлгүүр" || b.paid === 0 || b.createdAt < weekAgo) continue;
    const d = days.find((x) => x.date === fmtDateTime(b.createdAt.toISOString()).slice(0, 10));
    if (d) d.pms += b.paid;
  }

  const roomParts = [
    { label: t("Сул"), value: rooms.filter((r) => r.status === "Сул").length, color: "#10b981" },
    { label: t("Захиалгатай"), value: occupied, color: "#3d63f2" },
    { label: t("Цэвэрлэгээ"), value: rooms.filter((r) => r.status === "Цэвэрлэгээ").length, color: "#f59e0b" },
    { label: t("Засвар"), value: rooms.filter((r) => r.status === "Засвар").length, color: "#f43f5e" },
  ];

  return (
    <>
      {denied && <div className="mb-5"><Alert tone="amber">{t("Танд ({role}) тэр хуудсыг үзэх эрх байхгүй байна.", { role: t(roleLabel[user.role]) })}</Alert></div>}
      <PageHeader
        eyebrow={user.org.name}
        title={t("Сайн байна уу, {name}", { name: user.name.split(" ")[0] })}
        subtitle={`${today} · ${t(roleLabel[user.role])}`}
        action={<Link href="/admin/bookings" className="btn-primary">{t("+ Шинэ захиалга")}</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat delay={0} icon="🛏️" label={t("Дүүргэлт")} value={<CountUp value={occupancy} kind="percent" />} hint={t("{n} / {total} өрөө", { n: occupied, total: rooms.length })} />
        <Stat delay={60} accent="emerald" icon="🛬" label={t("Өнөөдөр ирэх")} value={<CountUp value={arrivals.length} />} hint={arrivals.map((b) => b.guest).join(", ") || t("Ирэх зочин алга")} />
        <Stat delay={120} accent="violet" icon="🛫" label={t("Өнөөдөр гарах")} value={<CountUp value={departures.length} />} hint={departures.map((b) => b.guest).join(", ") || t("Гарах зочин алга")} />
        {finance ? (
          <Stat delay={180} accent="amber" icon="⏳" label={t("Төлөгдөөгүй үлдэгдэл")} value={<CountUp value={outstanding} kind="money" />} hint={pendingQpay ? t("{n} QPay төлбөр хүлээгдэж буй", { n: pendingQpay }) : t("Идэвхтэй захиалгуудаас")} />
        ) : (
          <Stat delay={180} accent="amber" icon="🧹" label={t("Цэвэрлэх өрөө")} value={<CountUp value={roomParts[2].value} />} />
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          finance && { href: "/admin/reports", k: t("Өнөөдрийн орлого"), v: fmt(days[6].pos + days[6].online + days[6].pms), c: "text-emerald-600" },
          { href: "/admin/bookings", k: t("Өнөөдрийн шинэ захиалга"), v: String(newToday), c: "text-brand-600" },
          { href: "/admin/calendar", k: t("Сул өрөө"), v: `${free} / ${rooms.length}`, c: "text-fg" },
          { href: "/admin/housekeeping", k: t("Цэвэрлэх өрөө"), v: String(dirty), c: dirty ? "text-rose-600" : "text-fg" },
          { href: "/admin/maintenance", k: t("Нээлттэй засвар"), v: String(openTickets), c: openTickets ? "text-amber-600" : "text-fg" },
          { href: "/admin/inventory", k: t("Нөөц багассан"), v: String(lowStock), c: lowStock ? "text-rose-600" : "text-fg" },
        ]
          .filter((x): x is { href: string; k: string; v: string; c: string } => !!x)
          .map((x, i) => (
            <Link key={x.href} href={x.href} className="card card-hover animate-fade-up p-4" style={{ animationDelay: `${200 + i * 40}ms` }}>
              <p className="text-xs text-slate-500">{x.k}</p>
              <p className={`mt-1 text-lg font-semibold tabular-nums ${x.c}`}>{x.v}</p>
            </Link>
          ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {finance && (
          <div className="card animate-fade-up p-6 [animation-delay:200ms] xl:col-span-2">
            <RevenueChart days={days.map((d) => ({ ...d, label: t(d.label) }))} />
          </div>
        )}
        <div className={`card animate-fade-up p-6 [animation-delay:260ms] ${finance ? "" : "xl:col-span-3"}`}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">{t("Өрөөний төлөв")}</h2>
            <Link href="/admin/rooms" className="text-sm text-brand-600 hover:underline">{t("Бүгд →")}</Link>
          </div>
          <div className="mt-6"><Donut parts={roomParts} /></div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="card animate-fade-up overflow-hidden [animation-delay:320ms]">
          <div className="flex items-center justify-between p-5">
            <h2 className="font-semibold">{t("Сүүлийн захиалгууд")}</h2>
            <Link href="/admin/bookings" className="text-sm text-brand-600 hover:underline">{t("Бүгд →")}</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {bookings.slice(0, 6).map((b) => (
              <li key={b.id} className="flex items-center gap-3 px-5 py-3 text-sm transition hover:bg-slate-50/70">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">{b.guest.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{b.guest}</p>
                  <p className="truncate text-xs text-slate-500">BK-{b.number} · {b.room ? t("Өрөө {n}", { n: b.room.number }) : b.tour?.title} · {b.checkIn}</p>
                </div>
                <Badge tone={statusTone[b.status]}>{t(b.status)}</Badge>
              </li>
            ))}
          </ul>
        </div>
        {finance && (
          <div className="card animate-fade-up overflow-hidden [animation-delay:380ms]">
            <div className="flex items-center justify-between p-5">
              <h2 className="font-semibold">{t("Сүүлийн гүйлгээ")}</h2>
              <Link href="/admin/sales" className="text-sm text-brand-600 hover:underline">{t("Бүгд →")}</Link>
            </div>
            <ul className="divide-y divide-slate-100">
              {sales.slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3 text-sm transition hover:bg-slate-50/70">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ${s.method === "QPay" ? "bg-[#00a0e3]/10 text-[#0089c4]" : "bg-slate-100 text-slate-600"}`}>{s.method === "QPay" ? "QP" : s.channel === "POS" ? "₮" : "🛍"}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{s.items.map((i) => i.name).join(", ")}</p>
                    <p className="truncate text-xs text-slate-500">S-{s.number} · {t(s.customer)} · {t(s.method)}</p>
                  </div>
                  <p className={`font-semibold tabular-nums ${s.total < 0 ? "text-rose-600" : ""}`}>{fmt(s.total)}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
