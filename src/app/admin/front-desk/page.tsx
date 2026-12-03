import type { Metadata } from "next";
import Link from "next/link";
import { FrontDesk } from "@/app/admin/calendar/client";
import { getT } from "@/i18n/server";
import { dashboardWindow, fmt } from "@/lib/data";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { Badge, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Front Desk" };

export default async function FrontDeskPage() {
  const user = await requireUser("bookings.manage");
  const t = await getT();
  const orgId = user.org.id;
  const { today } = dashboardWindow();
  const [arrivals, departures, inHouse, rooms] = await Promise.all([
    db.booking.findMany({ where: { orgId, checkIn: today, status: { in: ["Хүлээгдэж буй", "Баталгаажсан"] } }, include: { room: true, tour: true }, orderBy: { number: "asc" } }),
    db.booking.findMany({ where: { orgId, checkOut: { lte: today }, status: "Буудалласан" }, include: { room: true, tour: true }, orderBy: { number: "asc" } }),
    db.booking.findMany({ where: { orgId, status: "Буудалласан" }, include: { room: true, tour: true }, orderBy: { checkOut: "asc" } }),
    db.room.findMany({ where: { orgId }, select: { status: true, hkStatus: true } }),
  ]);
  const label = (b: (typeof inHouse)[number]) => (b.room ? t("Өрөө {n}", { n: b.room.number }) : b.tour?.title ?? "—");
  const row = (b: (typeof inHouse)[number]) => ({ id: b.id, number: b.number, guest: b.guest, guests: b.guests, status: b.status, label: label(b), due: b.total - b.paid });
  const ready = rooms.filter((r) => r.status === "Сул" && r.hkStatus === "Цэвэр").length;
  const dirty = rooms.filter((r) => r.hkStatus !== "Цэвэр").length;

  const stats = [
    { k: t("Өнөөдөр ирэх"), v: arrivals.length, c: "text-emerald-600" },
    { k: t("Өнөөдөр гарах"), v: departures.length, c: "text-amber-600" },
    { k: t("Буудалласан"), v: inHouse.length, c: "text-brand-600" },
    { k: t("Бэлэн сул өрөө"), v: ready, c: "text-fg" },
    { k: t("Цэвэрлэх өрөө"), v: dirty, c: "text-rose-600" },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="PMS"
        title={t("Front Desk")}
        subtitle={t("Ирэлт, гаралт, буудалласан зочид · {date}", { date: today })}
        action={<Link href="/admin/bookings" className="btn-primary">{t("+ Шинэ захиалга")}</Link>}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map((s, i) => (
          <div key={s.k} className="card animate-fade-up p-4" style={{ animationDelay: `${i * 40}ms` }}>
            <p className="text-xs text-slate-500">{s.k}</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${s.c}`}>{s.v}</p>
          </div>
        ))}
      </div>
      <FrontDesk arrivals={arrivals.map(row)} departures={departures.map(row)} />

      <div className="card mt-6 animate-fade-up overflow-x-auto p-0">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="font-semibold text-fg">{t("Буудалласан зочид")}</h2>
          <span className="text-xs text-slate-500">{t("Өрөө шилжүүлэх, нэмэлт төлбөр бичихийн тулд зочин дээр дарна уу")}</span>
        </div>
        <table className="w-full min-w-[700px] text-sm">
          <thead className="border-y border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-5 py-2.5">{t("Зочин")}</th><th className="px-5 py-2.5">{t("Өрөө / Аялал")}</th><th className="px-5 py-2.5">{t("Гарах")}</th><th className="px-5 py-2.5 text-right">{t("Үлдэгдэл")}</th><th className="px-5 py-2.5" /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {inHouse.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50/60">
                <td className="px-5 py-3"><Link href={`/admin/bookings/${b.id}`} className="font-medium hover:text-brand-600 hover:underline">{b.guest}</Link><p className="text-xs text-slate-500">BK-{b.number} · {b.phone}</p></td>
                <td className="px-5 py-3">{label(b)}</td>
                <td className="px-5 py-3">{b.checkOut} {b.checkOut <= today && <Badge tone="amber">{t("Өнөөдөр")}</Badge>}</td>
                <td className={`px-5 py-3 text-right tabular-nums ${b.total > b.paid ? "font-semibold text-amber-600" : "text-emerald-600"}`}>{fmt(b.total - b.paid)}</td>
                <td className="px-5 py-3 text-right"><Link href={`/admin/bookings/${b.id}`} className="btn-ghost px-3 py-1.5 text-xs">{t("Folio")} →</Link></td>
              </tr>
            ))}
            {inHouse.length === 0 && <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">{t("Одоогоор буудалласан зочин алга")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
