import Link from "next/link";
import { notFound } from "next/navigation";
import { getT } from "@/i18n/server";
import { fmt } from "@/lib/data";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { Badge, statusTone } from "@/components/ui";
import { GuestEdit } from "./edit";

export default async function GuestDetail({ params }: PageProps<"/admin/guests/[id]">) {
  const user = await requireUser("guests.manage");
  const t = await getT();
  const { id } = await params;
  const g = await db.guest.findFirst({ where: { id, orgId: user.org.id }, include: { bookings: { include: { room: true, tour: true }, orderBy: { checkIn: "desc" } } } });
  if (!g) notFound();
  const valid = g.bookings.filter((b) => b.status !== "Цуцалсан");
  const nights = valid.reduce((a, b) => a + Math.max(0, Math.round((Date.parse(b.checkOut) - Date.parse(b.checkIn)) / 86_400_000)), 0);
  const stats = [
    { k: t("Ирсэн"), v: String(valid.length) },
    { k: t("Нийт шөнө"), v: String(nights) },
    { k: t("Нийт зарцуулсан"), v: fmt(valid.reduce((a, b) => a + b.paid, 0)) },
    { k: t("Үлдэгдэл"), v: fmt(valid.reduce((a, b) => a + Math.max(0, b.total - b.paid), 0)) },
  ];
  return (
    <div>
      <Link href="/admin/guests" className="mb-4 inline-block text-sm text-slate-500 hover:text-fg">← {t("Зочид")}</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="flex items-center gap-2 text-[26px] font-semibold tracking-tight text-fg">{g.name}{g.vip && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">VIP</span>}</h1>
          <p className="mt-1 text-sm text-slate-500">{g.phone}{g.email && ` · ${g.email}`}{g.country && ` · ${g.country}`}{g.document && ` · ${g.document}`}</p>
        </div>
        <GuestEdit id={g.id} initial={{ name: g.name, phone: g.phone, email: g.email, country: g.country, document: g.document, preferences: g.preferences, notes: g.notes, vip: g.vip }} />
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => <div key={s.k} className="card animate-fade-up p-4"><p className="text-xs text-slate-500">{s.k}</p><p className="mt-1 text-xl font-semibold tabular-nums text-fg">{s.v}</p></div>)}
      </div>
      {(g.preferences || g.notes) && (
        <div className="card mb-6 grid gap-4 animate-fade-up p-5 sm:grid-cols-2">
          <div><p className="text-xs font-medium uppercase text-slate-500">{t("Хүсэлт, сонголт")}</p><p className="mt-1 text-sm">{g.preferences || "—"}</p></div>
          <div><p className="text-xs font-medium uppercase text-slate-500">{t("Дотоод тэмдэглэл")}</p><p className="mt-1 text-sm">{g.notes || "—"}</p></div>
        </div>
      )}
      <div className="card animate-fade-up overflow-x-auto p-0">
        <h2 className="px-5 py-4 font-semibold text-fg">{t("Захиалгын түүх")}</h2>
        <table className="w-full min-w-[600px] text-sm">
          <tbody className="divide-y divide-slate-100 border-t border-slate-100">
            {g.bookings.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50/60">
                <td className="px-5 py-3"><Link href={`/admin/bookings/${b.id}`} className="font-mono text-xs text-brand-600 hover:underline">BK-{b.number}</Link></td>
                <td className="px-5 py-3">{b.room ? t("Өрөө {n}", { n: b.room.number }) : b.tour?.title ?? "—"}</td>
                <td className="px-5 py-3 text-xs">{b.checkIn} → {b.checkOut}</td>
                <td className="px-5 py-3"><Badge tone={statusTone[b.status]}>{t(b.status)}</Badge></td>
                <td className="px-5 py-3 text-right tabular-nums">{fmt(b.total)}</td>
              </tr>
            ))}
            {g.bookings.length === 0 && <tr><td className="px-5 py-10 text-center text-slate-500">{t("Захиалга алга")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
