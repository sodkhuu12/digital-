import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { GuestsClient } from "./client";

export const metadata: Metadata = { title: "Guests" };

export default async function GuestsPage() {
  const user = await requireUser("guests.manage");
  await getT();
  const guests = await db.guest.findMany({
    where: { orgId: user.org.id },
    include: { bookings: { select: { total: true, paid: true, status: true, checkIn: true } } },
    orderBy: { createdAt: "desc" },
    take: 1000,
  });
  return (
    <GuestsClient
      guests={guests.map((g) => {
        const valid = g.bookings.filter((b) => b.status !== "Цуцалсан");
        return {
          id: g.id, name: g.name, phone: g.phone, email: g.email, country: g.country, document: g.document, preferences: g.preferences, notes: g.notes, vip: g.vip,
          stays: valid.length, spent: valid.reduce((a, b) => a + b.paid, 0), last: valid.map((b) => b.checkIn).sort().at(-1) ?? "",
        };
      })}
    />
  );
}
