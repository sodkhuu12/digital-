import { getT } from "@/i18n/server";
import { can } from "@/lib/permissions";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { BookingsClient } from "./client";

export default async function BookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  const { q } = await searchParams;
  const user = await requireUser("bookings.manage");
  const orgId = user.org.id;
  const t = await getT();
  const [bookings, rooms, tours, rates, promos] = await Promise.all([
    db.booking.findMany({ where: { orgId }, orderBy: { number: "desc" }, include: { room: true, tour: true } }),
    db.room.findMany({ where: { orgId }, orderBy: { number: "asc" } }),
    db.tour.findMany({ where: { orgId, active: true }, orderBy: { title: "asc" } }),
    db.ratePlan.findMany({ where: { orgId, active: true } }),
    db.promo.findMany({ where: { orgId, active: true } }),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <BookingsClient
      initialQuery={typeof q === "string" ? q.slice(0, 60) : ""}
      canDelete={can(user.role, "bookings.delete")}
      rates={rates.map((r) => ({ name: r.name, roomType: r.roomType, startDate: r.startDate, endDate: r.endDate, price: r.price, active: r.active }))}
      promos={promos.filter((p) => !p.validTo || p.validTo >= today).map((p) => ({ code: p.code, percent: p.percent }))}
      rooms={rooms.map((r) => ({ id: r.id, number: r.number, type: r.type, property: r.property, price: r.price, capacity: r.capacity, status: r.status }))}
      tours={tours.map((tr) => ({ id: tr.id, title: tr.title, days: tr.days, price: tr.price }))}
      bookings={bookings.map((b) => ({
        id: b.id, number: b.number, guest: b.guest, phone: b.phone, email: b.email, guests: b.guests,
        label: b.room ? t("Өрөө {n}", { n: b.room.number }) : b.tour?.title ?? "—", checkIn: b.checkIn, checkOut: b.checkOut,
        total: b.total, paid: b.paid, status: b.status, source: b.source, note: b.note,
      }))}
    />
  );
}
