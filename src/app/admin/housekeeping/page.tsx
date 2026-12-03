import type { Metadata } from "next";
import { dashboardWindow } from "@/lib/data";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { HousekeepingClient } from "./client";

export const metadata: Metadata = { title: "Housekeeping" };

export default async function HousekeepingPage() {
  const user = await requireUser("housekeeping.manage");
  const { today } = dashboardWindow();
  const [rooms, members] = await Promise.all([
    db.room.findMany({
      where: { orgId: user.org.id },
      orderBy: [{ property: "asc" }, { number: "asc" }],
      include: { bookings: { where: { status: { in: ["Баталгаажсан", "Буудалласан", "Хүлээгдэж буй"] }, checkIn: { lte: today }, checkOut: { gte: today } }, select: { checkIn: true, checkOut: true, status: true, guest: true } } },
    }),
    db.membership.findMany({ where: { orgId: user.org.id }, include: { user: { select: { name: true } } } }),
  ]);
  return (
    <HousekeepingClient
      staff={members.map((m) => m.user.name)}
      rooms={rooms.map((r) => {
        const stay = r.bookings.find((b) => b.status === "Буудалласан");
        const arriving = r.bookings.some((b) => b.checkIn === today && b.status !== "Буудалласан");
        const departing = r.bookings.some((b) => b.checkOut === today && b.status === "Буудалласан");
        return {
          id: r.id, number: r.number, type: r.type, property: r.property, status: r.status, hkStatus: r.hkStatus, hkAssignee: r.hkAssignee, hkNote: r.hkNote,
          occupied: !!stay, arriving, departing,
        };
      })}
    />
  );
}
