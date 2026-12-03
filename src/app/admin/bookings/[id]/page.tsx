import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getT } from "@/i18n/server";
import { fmtDateTime, nightsBetween } from "@/lib/data";
import { can } from "@/lib/permissions";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { FolioClient } from "./client";

export const metadata: Metadata = { title: "Folio" };

export default async function BookingDetail({ params }: PageProps<"/admin/bookings/[id]">) {
  const user = await requireUser("bookings.manage");
  const t = await getT();
  const { id } = await params;
  const orgId = user.org.id;
  const b = await db.booking.findFirst({
    where: { id, orgId },
    include: { room: true, tour: true, folio: { orderBy: { createdAt: "asc" } }, guestRecord: true },
  });
  if (!b) notFound();
  const [rooms, group] = await Promise.all([
    db.room.findMany({ where: { orgId, NOT: { status: "Засвар" } }, orderBy: { number: "asc" } }),
    b.groupName ? db.booking.findMany({ where: { orgId, groupName: b.groupName, checkIn: b.checkIn }, include: { room: true }, orderBy: { number: "asc" } }) : Promise.resolve([]),
  ]);

  const extras = b.folio.filter((f) => f.kind === "charge").reduce((a, f) => a + f.amount, 0);
  const base = b.total - extras;
  const loggedPaid = b.folio.reduce((a, f) => a + (f.kind === "payment" ? f.amount : f.kind === "refund" ? -f.amount : 0), 0);

  return (
    <div>
      <Link href="/admin/bookings" className="mb-4 inline-block text-sm text-slate-500 hover:text-fg">← {t("Захиалга")}</Link>
      <FolioClient
        org={{ name: user.org.name, vatPct: Math.round(user.org.vatRate * 100) }}
        canRefund={can(user.role, "sales.refund")}
        booking={{
          id: b.id, number: b.number, guest: b.guest, phone: b.phone, email: b.email, guests: b.guests, checkIn: b.checkIn, checkOut: b.checkOut,
          nights: nightsBetween(b.checkIn, b.checkOut), status: b.status, source: b.source, note: b.note, groupName: b.groupName,
          promoCode: b.promoCode, discount: b.discount, total: b.total, paid: b.paid, guestId: b.guestId,
          roomId: b.roomId, label: b.room ? t("Өрөө {n}", { n: b.room.number }) + ` · ${t(b.room.type)}` : b.tour?.title ?? "—",
          createdAt: fmtDateTime(b.createdAt.toISOString()), vip: b.guestRecord?.vip ?? false, preferences: b.guestRecord?.preferences ?? "",
        }}
        lines={[
          { id: "base", kind: "charge", description: b.room ? t("Байрны төлбөр ({n} шөнө)", { n: nightsBetween(b.checkIn, b.checkOut) }) : t("Аяллын төлбөр"), amount: base, method: "", userName: "", createdAt: fmtDateTime(b.createdAt.toISOString()) },
          ...(b.paid - loggedPaid > 0
            ? [{ id: "legacy", kind: "payment", description: t("Өмнөх төлбөр"), amount: b.paid - loggedPaid, method: "", userName: "", createdAt: fmtDateTime(b.createdAt.toISOString()) }]
            : []),
          ...b.folio.map((f) => ({ id: f.id, kind: f.kind, description: f.description, amount: f.amount, method: f.method, userName: f.userName, createdAt: fmtDateTime(f.createdAt.toISOString()) })),
        ]}
        rooms={rooms.filter((r) => r.id !== b.roomId && r.capacity >= b.guests).map((r) => ({ id: r.id, label: `${r.number} · ${t(r.type)} · ${r.property}` }))}
        group={group.filter((g) => g.id !== b.id).map((g) => ({ id: g.id, number: g.number, label: g.room?.number ?? "—", status: g.status, balance: g.total - g.paid }))}
      />
    </div>
  );
}
