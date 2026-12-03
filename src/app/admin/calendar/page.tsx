import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/i18n/server";
import { dashboardWindow } from "@/lib/data";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { PageHeader } from "@/components/ui";
import { FrontDesk } from "./client";

export const metadata: Metadata = { title: "Календарь" };

const DAYS = 14;
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const diff = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
const WD = ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"];

const barTone: Record<string, string> = {
  "Хүлээгдэж буй": "bg-amber-400/90 text-amber-950",
  Баталгаажсан: "bg-brand-500 text-white",
  Буудалласан: "bg-emerald-500 text-white",
  Гарсан: "bg-slate-400 text-white",
};

export default async function CalendarPage({ searchParams }: PageProps<"/admin/calendar">) {
  const user = await requireUser("bookings.manage");
  const t = await getT();
  const { today } = dashboardWindow();
  const sp = await searchParams;
  const start = typeof sp.start === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.start) ? sp.start : addDays(today, -1);
  const end = addDays(start, DAYS);
  const orgId = user.org.id;

  const [rooms, bookings, arrivals, departures] = await Promise.all([
    db.room.findMany({ where: { orgId }, orderBy: [{ property: "asc" }, { number: "asc" }] }),
    db.booking.findMany({
      where: { orgId, roomId: { not: null }, status: { not: "Цуцалсан" }, checkIn: { lt: end }, checkOut: { gt: start } },
      select: { id: true, number: true, guest: true, roomId: true, checkIn: true, checkOut: true, status: true, guests: true },
    }),
    db.booking.findMany({
      where: { orgId, checkIn: today, status: { in: ["Хүлээгдэж буй", "Баталгаажсан"] } },
      include: { room: true, tour: true }, orderBy: { number: "asc" },
    }),
    db.booking.findMany({
      where: { orgId, checkOut: today, status: "Буудалласан" },
      include: { room: true, tour: true }, orderBy: { number: "asc" },
    }),
  ]);

  const days = Array.from({ length: DAYS }, (_, i) => {
    const date = addDays(start, i);
    const dow = new Date(`${date}T12:00:00Z`).getUTCDay();
    return { date, day: date.slice(8), wd: t(WD[dow]), weekend: dow === 0 || dow === 6, today: date === today };
  });
  const occupied = days.map((d) => bookings.filter((b) => b.checkIn <= d.date && b.checkOut > d.date).length);
  const groups = [...new Set(rooms.map((r) => r.property))];
  const row = (b: { id: string; number: number; guest: string; checkIn: string; checkOut: string; status: string; guests: number }) => ({
    id: b.id, number: b.number, guest: b.guest, status: b.status, guests: b.guests, checkIn: b.checkIn, checkOut: b.checkOut,
  });

  return (
    <div>
      <PageHeader
        eyebrow="PMS"
        title={t("Өрөөний календарь")}
        subtitle={t("{n} хоногийн ачаалал · {from} — {to}", { n: DAYS, from: start, to: addDays(end, -1) })}
        action={
          <div className="flex gap-2">
            <Link className="btn border border-slate-200 bg-surface px-3 hover:bg-slate-50" href={`/admin/calendar?start=${addDays(start, -7)}`}>← {t("7 хоног")}</Link>
            <Link className="btn border border-slate-200 bg-surface px-3 hover:bg-slate-50" href="/admin/calendar">{t("Өнөөдөр")}</Link>
            <Link className="btn border border-slate-200 bg-surface px-3 hover:bg-slate-50" href={`/admin/calendar?start=${addDays(start, 7)}`}>{t("7 хоног")} →</Link>
          </div>
        }
      />

      <FrontDesk
        arrivals={arrivals.map((b) => ({ ...row(b), label: b.room ? t("Өрөө {n}", { n: b.room.number }) : b.tour?.title ?? "—", due: b.total - b.paid }))}
        departures={departures.map((b) => ({ ...row(b), label: b.room ? t("Өрөө {n}", { n: b.room.number }) : b.tour?.title ?? "—", due: b.total - b.paid }))}
      />

      <div className="card mt-6 animate-fade-up overflow-x-auto p-0">
        {rooms.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">{t("Өрөө бүртгэгдээгүй байна. “Өрөө / Гэр” хэсгээс нэмнэ үү.")}</p>
        ) : (
          <div className="min-w-[900px]" style={{ display: "grid", gridTemplateColumns: `160px repeat(${DAYS}, minmax(52px, 1fr))` }}>
            <div className="sticky left-0 z-10 border-b border-slate-200 bg-surface px-4 py-3 text-xs font-medium text-slate-500">{t("Өрөө")}</div>
            {days.map((d) => (
              <div key={d.date} className={`border-b border-l border-slate-200 py-2 text-center ${d.today ? "bg-brand-50" : d.weekend ? "bg-slate-50" : ""}`}>
                <div className={`text-[11px] ${d.today ? "font-semibold text-brand-600" : "text-slate-500"}`}>{d.wd}</div>
                <div className={`text-sm font-semibold ${d.today ? "text-brand-600" : "text-fg"}`}>{d.day}</div>
              </div>
            ))}

            {groups.map((g) => (
              <div key={g} className="contents">
                <div className="sticky left-0 z-10 bg-slate-50 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500" style={{ gridColumn: `1 / span ${DAYS + 1}` }}>{g}</div>
                {rooms.filter((r) => r.property === g).map((r) => {
                  const rb = bookings.filter((b) => b.roomId === r.id);
                  return (
                    <div key={r.id} className="contents">
                      <div className="sticky left-0 z-10 border-b border-slate-100 bg-surface px-4 py-2.5">
                        <div className="text-sm font-medium text-fg">{r.number}</div>
                        <div className="truncate text-[11px] text-slate-500">{r.type}</div>
                      </div>
                      <div className="relative border-b border-slate-100" style={{ gridColumn: `2 / span ${DAYS}` }}>
                        <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${DAYS}, 1fr)` }}>
                          {days.map((d) => <div key={d.date} className={`border-l border-slate-100 ${d.today ? "bg-brand-50/60" : d.weekend ? "bg-slate-50/60" : ""}`} />)}
                        </div>
                        {rb.map((b) => {
                          const from = Math.max(0, diff(start, b.checkIn));
                          const to = Math.min(DAYS, diff(start, b.checkOut));
                          if (to <= from) return null;
                          return (
                            <Link
                              key={b.id}
                              href={`/admin/bookings?q=BK-${b.number}`}
                              title={`#${b.number} · ${b.guest} · ${b.checkIn} → ${b.checkOut} · ${t(b.status)}`}
                              className={`absolute top-1.5 bottom-1.5 flex items-center overflow-hidden rounded-lg px-2 text-xs font-medium shadow-sm transition hover:brightness-110 ${barTone[b.status] ?? "bg-slate-400 text-white"}`}
                              style={{ left: `calc(${(from / DAYS) * 100}% + 2px)`, width: `calc(${((to - from) / DAYS) * 100}% - 4px)` }}
                            >
                              <span className="truncate">{b.guest}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}

            <div className="sticky left-0 z-10 bg-surface px-4 py-2.5 text-xs font-medium text-slate-500">{t("Дүүргэлт")}</div>
            {occupied.map((n, i) => (
              <div key={days[i].date} className="border-l border-slate-100 py-2.5 text-center text-xs font-semibold text-fg">
                {Math.round((n / rooms.length) * 100)}%
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
        {Object.entries(barTone).map(([s, c]) => (
          <span key={s} className="flex items-center gap-1.5"><span className={`size-3 rounded ${c.split(" ")[0]}`} />{t(s)}</span>
        ))}
      </div>
    </div>
  );
}
