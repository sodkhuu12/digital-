// Локал хөгжүүлэлтийн түүвэр өгөгдөл: npm run db:sample (production-д ажиллахгүй)
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { pooledDbUrl } from "../src/lib/db-url";
import { posItems, seedBookings, seedRooms, seedSales, tours } from "../src/lib/data";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: pooledDbUrl()?.url ?? "" }) });

// Локал туршилтын хэрэглэгчид — production-д ашиглахгүй
const SAMPLE_PASSWORD = "demo1234";
const users = [
  { email: "owner@demo.mn", name: "Болд (Эзэмшигч)", role: "owner" },
  { email: "admin@demo.mn", name: "Сараа (Админ)", role: "admin" },
  { email: "member@demo.mn", name: "Тэмүүлэн (Ресепшн)", role: "member" },
];

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Түүвэр өгөгдлийг production-д оруулахгүй");
  await db.organization.deleteMany({ where: { slug: "nuudel" } });
  await db.user.deleteMany({ where: { email: { in: users.map((u) => u.email) } } });

  const org = await db.organization.create({ data: { name: "Нүүдэл Буудал", slug: "nuudel", plan: "Pro" } });
  const hash = await bcrypt.hash(SAMPLE_PASSWORD, 12);
  for (const u of users) {
    await db.user.create({
      data: { email: u.email, name: u.name, passwordHash: hash, memberships: { create: { orgId: org.id, role: u.role } } },
    });
  }

  const roomIds: Record<string, string> = {};
  for (const r of seedRooms) {
    const room = await db.room.create({
      data: { orgId: org.id, number: r.number, type: r.type, property: r.property, price: r.price, capacity: r.capacity, status: r.status },
    });
    roomIds[r.id] = room.id;
  }

  const tourIds: Record<string, string> = {};
  for (const t of tours) {
    const tour = await db.tour.create({
      data: {
        orgId: org.id, slug: t.id, title: t.title, location: t.location, days: t.days, price: t.price, rating: t.rating,
        category: t.category, gradient: t.image, emoji: t.emoji, description: t.description, includes: JSON.stringify(t.includes), seats: t.seats,
      },
    });
    tourIds[t.id] = tour.id;
  }

  for (const p of posItems) {
    await db.posItem.create({ data: { orgId: org.id, name: p.name, price: p.price, category: p.category, emoji: p.emoji } });
  }

  for (const b of seedBookings) {
    await db.booking.create({
      data: {
        orgId: org.id, number: Number(b.id.split("-")[1]), guest: b.guest, phone: b.phone, email: b.email,
        roomId: b.roomId ? roomIds[b.roomId] : null, tourId: b.tourId ? tourIds[b.tourId] : null,
        checkIn: b.checkIn, checkOut: b.checkOut, guests: b.guests, total: b.total, paid: b.paid, status: b.status, source: b.source,
      },
    });
  }

  for (const s of seedSales) {
    const subtotal = s.items.reduce((a, i) => a + i.qty * i.price, 0);
    await db.sale.create({
      data: {
        orgId: org.id, number: Number(s.id.split("-")[1]), channel: s.channel, method: s.method, customer: s.customer,
        subtotal, total: s.total, createdAt: new Date(s.createdAt),
        items: { create: s.items },
      },
    });
  }

  await db.auditLog.create({ data: { orgId: org.id, userName: "Систем", action: "seed", detail: "Түүвэр өгөгдөл үүсгэв" } });
  console.log(`✓ Түүвэр байгууллага "${org.name}" үүслээ. Нэвтрэх: ${users.map((u) => u.email).join(", ")}`);
}

main().finally(() => db.$disconnect());
