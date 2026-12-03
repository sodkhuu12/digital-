import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { quoteRoom } from "@/lib/rates";
import { db } from "./db";

export type ShopTour = {
  id: string; slug: string; title: string; location: string; days: number; price: number; rating: number;
  category: string; gradient: string; emoji: string; description: string; includes: string[]; seats: number;
};

/** Нийтэд харагдах өрөөний төрөл (property + type-аар бүлэглэсэн) */
export type ShopRoomType = {
  key: string; property: string; type: string; capacity: number; price: number; count: number; emoji: string; gradient: string;
};

const roomLook = (type: string) => {
  const t = type.toLowerCase();
  if (t.includes("гэр") || t.includes("ger")) return { emoji: "⛺", gradient: "from-amber-300 to-orange-600" };
  if (t.includes("делюкс") || t.includes("deluxe")) return { emoji: "🛋️", gradient: "from-sky-400 to-indigo-700" };
  if (t.includes("люкс") || t.includes("сюит") || t.includes("suite")) return { emoji: "👑", gradient: "from-violet-400 to-fuchsia-700" };
  if (t.includes("байшин") || t.includes("cabin") || t.includes("house")) return { emoji: "🏡", gradient: "from-emerald-400 to-teal-700" };
  return { emoji: "🛏️", gradient: "from-brand-400 to-brand-700" };
};

export const roomKey = (property: string, type: string) => `${property}::${type}`;

export const getShop = cache(async (slug: string) => {
  const org = await db.organization.findUnique({ where: { slug } });
  if (!org) notFound();
  const [tours, rooms] = await Promise.all([
    db.tour.findMany({ where: { orgId: org.id, active: true }, orderBy: { rating: "desc" } }),
    db.room.findMany({ where: { orgId: org.id }, select: { property: true, type: true, capacity: true, price: true } }),
  ]);
  const groups = new Map<string, ShopRoomType>();
  for (const r of rooms) {
    const key = roomKey(r.property, r.type);
    const g = groups.get(key);
    if (g) {
      g.count++;
      g.capacity = Math.max(g.capacity, r.capacity);
      g.price = Math.min(g.price, r.price);
    } else groups.set(key, { key, property: r.property, type: r.type, capacity: r.capacity, price: r.price, count: 1, ...roomLook(r.type) });
  }
  return {
    org: {
      id: org.id, name: org.name, slug: org.slug, phone: org.phone, email: org.email, address: org.address,
      checkInTime: org.checkInTime, checkOutTime: org.checkOutTime,
    },
    tours: tours.map<ShopTour>((t) => ({
      id: t.id, slug: t.slug, title: t.title, location: t.location, days: t.days, price: t.price, rating: t.rating,
      category: t.category, gradient: t.gradient, emoji: t.emoji, description: t.description, includes: JSON.parse(t.includes), seats: t.seats,
    })),
    roomTypes: [...groups.values()].sort((a, b) => a.price - b.price),
  };
});

const ACTIVE = ["Хүлээгдэж буй", "Баталгаажсан", "Буудалласан"];

/** Тухайн хугацаанд сул байгаа өрөөнүүд (property+type-аар) */
export async function freeRooms(orgId: string, checkIn: string, checkOut: string, key?: { property: string; type: string }, client: Pick<typeof db, "room" | "booking"> = db) {
  const rooms = await client.room.findMany({
    where: { orgId, NOT: { status: "Засвар" }, ...(key ? { property: key.property, type: key.type } : {}) },
    orderBy: { number: "asc" },
  });
  const busy = await client.booking.findMany({
    where: { orgId, roomId: { in: rooms.map((r) => r.id) }, status: { in: ACTIVE }, checkIn: { lt: checkOut }, checkOut: { gt: checkIn } },
    select: { roomId: true },
  });
  const taken = new Set(busy.map((b) => b.roomId));
  return rooms.filter((r) => !taken.has(r.id));
}

export type StayOption = ShopRoomType & { available: number; total: number; nightly: { date: string; price: number }[]; plan?: string; includes: string };

/** Огноогоор сул өрөөний төрөл, улирлын үнээр тооцсон дүн */
export async function searchStays(orgId: string, checkIn: string, checkOut: string): Promise<StayOption[]> {
  const [free, rules] = await Promise.all([
    freeRooms(orgId, checkIn, checkOut),
    db.ratePlan.findMany({ where: { orgId, active: true, startDate: { lte: checkOut }, endDate: { gte: checkIn } } }),
  ]);
  const out = new Map<string, StayOption>();
  for (const r of free) {
    const key = roomKey(r.property, r.type);
    const q = quoteRoom(r, checkIn, checkOut, rules);
    const ex = out.get(key);
    if (ex) {
      ex.available++;
      ex.capacity = Math.max(ex.capacity, r.capacity);
      if (q.total < ex.total) Object.assign(ex, { total: q.total, nightly: q.nights.map(({ date, price }) => ({ date, price })), price: r.price });
      continue;
    }
    const plan = q.nights.find((n) => n.plan)?.plan;
    out.set(key, {
      key, property: r.property, type: r.type, capacity: r.capacity, price: r.price, count: 0, ...roomLook(r.type),
      available: 1, total: q.total, nightly: q.nights.map(({ date, price }) => ({ date, price })), plan,
      includes: rules.find((x) => x.name === plan)?.includes ?? "",
    });
  }
  return [...out.values()].sort((a, b) => a.total - b.total);
}

/** Аяллын тухайн өдрийн үлдсэн суудал */
export async function tourSeatsLeft(tourId: string, seats: number, date: string) {
  const booked = await db.booking.aggregate({ _sum: { guests: true }, where: { tourId, checkIn: date, status: { not: "Цуцалсан" } } });
  return Math.max(0, seats - (booked._sum.guests ?? 0));
}
