import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { quoteRoom } from "@/lib/rates";
import { db } from "./db";

type Tx = Prisma.TransactionClient | typeof db;

export const ACTIVE_BOOKING = ["Хүлээгдэж буй", "Баталгаажсан", "Буудалласан"];

/** Утасны дугаараар зочныг олж, байхгүй бол CRM-д үүсгэнэ */
export async function upsertGuest(tx: Tx, orgId: string, g: { name: string; phone: string; email?: string }) {
  const phone = g.phone.replace(/\s+/g, "");
  const found = await tx.guest.findUnique({ where: { orgId_phone: { orgId, phone } } });
  if (found) {
    if (g.email && !found.email) await tx.guest.update({ where: { id: found.id }, data: { email: g.email } });
    return found.id;
  }
  const created = await tx.guest.create({ data: { orgId, name: g.name, phone, email: g.email ?? "" } });
  return created.id;
}

export async function roomQuote(orgId: string, room: { type: string; price: number }, checkIn: string, checkOut: string) {
  const rules = await db.ratePlan.findMany({ where: { orgId, active: true, startDate: { lte: checkOut }, endDate: { gte: checkIn } } });
  return quoteRoom(room, checkIn, checkOut, rules);
}

/** Хүчинтэй урамшууллын кодын хувь (байхгүй бол null) */
export async function findPromo(orgId: string, code: string, today: string) {
  if (!code) return null;
  const p = await db.promo.findUnique({ where: { orgId_code: { orgId, code: code.trim().toUpperCase() } } });
  if (!p || !p.active || (p.validTo && p.validTo < today)) return null;
  return p;
}

/** Өрөөний давхцал шалгах (өөрийгөө оруулахгүй) */
export function findOverlap(roomId: string, checkIn: string, checkOut: string, excludeId?: string) {
  return db.booking.findFirst({
    where: { roomId, status: { in: ACTIVE_BOOKING }, checkIn: { lt: checkOut }, checkOut: { gt: checkIn }, NOT: excludeId ? { id: excludeId } : undefined },
  });
}

export async function nextBookingNumber(tx: Tx, orgId: string) {
  const last = await tx.booking.findFirst({ where: { orgId }, orderBy: { number: "desc" }, select: { number: true } });
  return (last?.number ?? 1000) + 1;
}
