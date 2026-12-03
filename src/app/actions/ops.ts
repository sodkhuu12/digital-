"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canAssignRole, roleRank, type Permission, type Role } from "@/lib/permissions";
import { audit, authorize, ForbiddenError, hashPassword, type CurrentUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { expirePayment, nextSaleNumber, publicPayment, settlePayment, startPayment } from "@/lib/server/payments";
import { mockMarkPaid, qpayMock, QPayError } from "@/lib/server/qpay";
import { getT } from "@/i18n/server";
import type { Vars } from "@/i18n/translate";

export type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

/** Эрх шалгаад үйлдэл гүйцэтгэнэ, алдааг хэрэглэгчид ойлгомжтой буцаана */
async function run<T>(perm: Permission, fn: (u: CurrentUser) => Promise<T>): Promise<Result<T>> {
  try {
    const user = await authorize(perm);
    const data = await fn(user);
    revalidatePath("/admin", "layout");
    return { ok: true, data };
  } catch (e) {
    const t = await getT();
    if (e instanceof UserError) return { ok: false, error: t(e.message, e.vars) };
    if (e instanceof ForbiddenError) return { ok: false, error: t(e.message) };
    if (e instanceof z.ZodError) return { ok: false, error: t(e.issues[0].message) };
    console.error(e);
    return { ok: false, error: t("Серверийн алдаа гарлаа. Дахин оролдоно уу.") };
  }
}
/** message нь монгол эх түлхүүр; run() орчуулна. Хувьсагчийг vars-аар дамжуулна. */
class UserError extends Error {
  constructor(message: string, readonly vars?: Vars) {
    super(message);
  }
}

const BOOKING_STATUSES = ["Хүлээгдэж буй", "Баталгаажсан", "Буудалласан", "Гарсан", "Цуцалсан"] as const;
const ROOM_STATUSES = ["Сул", "Захиалгатай", "Цэвэрлэгээ", "Засвар"] as const;
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Огноо буруу");
const nights = (a: string, b: string) => Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000));

// ───────────── Захиалга (PMS) ─────────────

const bookingSchema = z
  .object({
    guest: z.string().trim().min(2, "Зочны нэрийг оруулна уу"),
    phone: z.string().trim().regex(/^[+\d\s-]{6,}$/, "Утасны дугаар буруу"),
    email: z.union([z.literal(""), z.string().email("И-мэйл буруу")]),
    kind: z.enum(["room", "tour"]),
    roomId: z.string().optional(),
    tourId: z.string().optional(),
    checkIn: date,
    checkOut: date,
    guests: z.number().int().min(1).max(50),
    paid: z.number().int().min(0),
    source: z.enum(["Ресепшн", "Утас", "Онлайн дэлгүүр", "Booking.com"]),
    note: z.string().max(500).default(""),
  })
  .refine((d) => d.checkOut > d.checkIn, "Гарах огноо ирэх огнооноос хойно байх ёстой");

export async function createBooking(input: z.input<typeof bookingSchema>) {
  return run("bookings.manage", async (u) => {
    const d = bookingSchema.parse(input);
    let total = 0;
    if (d.kind === "room") {
      const room = await db.room.findFirst({ where: { id: d.roomId, orgId: u.org.id } });
      if (!room) throw new UserError("Өрөө сонгоно уу");
      if (d.guests > room.capacity) throw new UserError("Энэ өрөө {n} хүний багтаамжтай", { n: room.capacity });
      // Давхар захиалга шалгах
      const overlap = await db.booking.findFirst({
        where: { roomId: room.id, status: { in: ["Хүлээгдэж буй", "Баталгаажсан", "Буудалласан"] }, checkIn: { lt: d.checkOut }, checkOut: { gt: d.checkIn } },
      });
      if (overlap) throw new UserError("Өрөө {room} энэ хугацаанд захиалгатай байна (#{booking})", { room: room.number, booking: overlap.number });
      total = room.price * nights(d.checkIn, d.checkOut);
    } else {
      const tour = await db.tour.findFirst({ where: { id: d.tourId, orgId: u.org.id } });
      if (!tour) throw new UserError("Аялал сонгоно уу");
      total = tour.price * d.guests;
    }
    if (d.paid > total) throw new UserError("Төлсөн дүн нийт дүнгээс их байна");

    const booking = await db.$transaction(async (tx) => {
      const last = await tx.booking.findFirst({ where: { orgId: u.org.id }, orderBy: { number: "desc" } });
      const b = await tx.booking.create({
        data: {
          orgId: u.org.id, number: (last?.number ?? 1000) + 1, guest: d.guest, phone: d.phone, email: d.email,
          roomId: d.kind === "room" ? d.roomId : null, tourId: d.kind === "tour" ? d.tourId : null,
          checkIn: d.checkIn, checkOut: d.checkOut, guests: d.guests, total, paid: d.paid, note: d.note,
          status: d.paid >= total ? "Баталгаажсан" : "Хүлээгдэж буй", source: d.source,
        },
      });
      if (b.roomId) await tx.room.update({ where: { id: b.roomId }, data: { status: "Захиалгатай" } });
      return b;
    });
    await audit(u, u.org.id, "booking.create", `#${booking.number} ${booking.guest}`);
    return booking.number;
  });
}

export async function setBookingStatus(id: string, status: string) {
  return run("bookings.manage", async (u) => {
    const s = z.enum(BOOKING_STATUSES).parse(status);
    const b = await db.booking.findFirst({ where: { id, orgId: u.org.id } });
    if (!b) throw new UserError("Захиалга олдсонгүй");
    await db.booking.update({ where: { id }, data: { status: s } });
    if (b.roomId) {
      const roomStatus = s === "Гарсан" ? "Цэвэрлэгээ" : s === "Цуцалсан" ? "Сул" : "Захиалгатай";
      await db.room.update({ where: { id: b.roomId }, data: { status: roomStatus } });
    }
    await audit(u, u.org.id, "booking.status", `#${b.number}: ${b.status} → ${s}`);
  });
}

export async function recordPayment(id: string, amount: number) {
  return run("bookings.manage", async (u) => {
    const amt = z.number().int().positive("Дүн буруу").parse(amount);
    const b = await db.booking.findFirst({ where: { id, orgId: u.org.id } });
    if (!b) throw new UserError("Захиалга олдсонгүй");
    if (amt > b.total - b.paid) throw new UserError("Үлдэгдлээс их дүн байна");
    const paid = b.paid + amt;
    await db.booking.update({
      where: { id },
      data: { paid, status: paid >= b.total && b.status === "Хүлээгдэж буй" ? "Баталгаажсан" : b.status },
    });
    await audit(u, u.org.id, "booking.payment", `#${b.number}: +${amt}₮`);
  });
}

export async function deleteBooking(id: string) {
  return run("bookings.delete", async (u) => {
    const b = await db.booking.findFirst({ where: { id, orgId: u.org.id } });
    if (!b) throw new UserError("Захиалга олдсонгүй");
    await db.booking.delete({ where: { id } });
    if (b.roomId && ["Хүлээгдэж буй", "Баталгаажсан", "Буудалласан"].includes(b.status))
      await db.room.update({ where: { id: b.roomId }, data: { status: "Сул" } });
    await audit(u, u.org.id, "booking.delete", `#${b.number} ${b.guest}`);
  });
}

// ───────────── Өрөө ─────────────

export async function setRoomStatus(id: string, status: string) {
  return run("rooms.manage", async (u) => {
    const s = z.enum(ROOM_STATUSES).parse(status);
    const r = await db.room.updateMany({ where: { id, orgId: u.org.id }, data: { status: s } });
    if (!r.count) throw new UserError("Өрөө олдсонгүй");
    await audit(u, u.org.id, "room.status", `${id} → ${s}`);
  });
}

const roomSchema = z.object({
  number: z.string().trim().min(1, "Өрөөний дугаар оруулна уу"),
  type: z.string().trim().min(1),
  property: z.string().trim().min(1, "Байршил оруулна уу"),
  price: z.number().int().positive("Үнэ оруулна уу"),
  capacity: z.number().int().min(1).max(20),
});

export async function saveRoom(id: string | null, input: z.input<typeof roomSchema>) {
  return run("rooms.edit", async (u) => {
    const d = roomSchema.parse(input);
    const dup = await db.room.findFirst({ where: { orgId: u.org.id, number: d.number, NOT: id ? { id } : undefined } });
    if (dup) throw new UserError("{number} дугаартай өрөө аль хэдийн байна", { number: d.number });
    if (id) await db.room.updateMany({ where: { id, orgId: u.org.id }, data: d });
    else await db.room.create({ data: { ...d, orgId: u.org.id } });
    await audit(u, u.org.id, id ? "room.update" : "room.create", d.number);
  });
}

export async function deleteRoom(id: string) {
  return run("rooms.edit", async (u) => {
    const r = await db.room.findFirst({ where: { id, orgId: u.org.id } });
    if (!r) throw new UserError("Өрөө олдсонгүй");
    await db.room.delete({ where: { id } });
    await audit(u, u.org.id, "room.delete", r.number);
  });
}

// ───────────── POS ─────────────

const posSchema = z.object({
  lines: z.array(z.object({ itemId: z.string(), qty: z.number().int().positive() })).min(1, "Сагс хоосон байна"),
  discountPct: z.number().min(0).max(100),
  method: z.enum(["Бэлэн", "Карт", "QPay", "Өрөөнд бичих"]),
  cash: z.number().min(0).default(0),
  bookingId: z.string().optional(),
  customer: z.string().trim().max(80).default(""),
});

async function pricePos(u: CurrentUser, d: z.output<typeof posSchema>) {
  // Үнийг клиентээс биш DB-ээс авна
  const items = await db.posItem.findMany({ where: { orgId: u.org.id, id: { in: d.lines.map((l) => l.itemId) }, active: true } });
  const lines = d.lines.map((l) => {
    const it = items.find((i) => i.id === l.itemId);
    if (!it) throw new UserError("Бараа олдсонгүй эсвэл идэвхгүй байна");
    return { name: it.name, qty: l.qty, price: it.price };
  });
  const subtotal = lines.reduce((a, l) => a + l.qty * l.price, 0);
  const discount = Math.round((subtotal * d.discountPct) / 100);
  const vat = Math.round((subtotal - discount) * u.org.vatRate);
  return { lines, subtotal, discount, vat, total: subtotal - discount + vat };
}

export type PosReceipt = {
  number: number; items: { name: string; qty: number; price: number }[]; subtotal: number; discount: number; vat: number;
  total: number; method: string; customer: string; change: number; createdAt: string; cashier: string;
};

export async function posCheckout(input: z.input<typeof posSchema>) {
  return run("pos.use", async (u): Promise<PosReceipt> => {
    const d = posSchema.parse(input);
    if (d.method === "QPay") throw new UserError("QPay төлбөрийг QR-ээр эхлүүлнэ үү");
    const { lines, subtotal, discount, vat, total } = await pricePos(u, d);
    if (d.method === "Бэлэн" && d.cash < total) throw new UserError("Өгсөн бэлэн мөнгө хүрэлцэхгүй байна");

    let customer = d.customer || "Зочин";
    let bookingId: string | undefined;
    if (d.method === "Өрөөнд бичих") {
      const b = await db.booking.findFirst({ where: { id: d.bookingId, orgId: u.org.id, status: "Буудалласан" }, include: { room: true } });
      if (!b) throw new UserError("Буудалласан зочны өрөөг сонгоно уу");
      customer = `Өрөө ${b.room?.number ?? "?"} · ${b.guest}`;
      bookingId = b.id;
    }

    const sale = await db.$transaction(async (tx) => {
      const s = await tx.sale.create({
        data: {
          orgId: u.org.id, number: await nextSaleNumber(tx, u.org.id), channel: "POS", method: d.method, customer,
          subtotal, discount, vat, total, bookingId, cashierId: u.id, items: { create: lines },
        },
      });
      // Өрөөнд бичсэн бол зочны тооцоонд (folio) нэмэгдэнэ
      if (bookingId) await tx.booking.update({ where: { id: bookingId }, data: { total: { increment: total } } });
      return s;
    });
    await audit(u, u.org.id, "pos.sale", `S-${sale.number} ${total}₮ ${d.method}`);
    return {
      number: sale.number, items: lines, subtotal, discount, vat, total, method: d.method, customer,
      change: d.method === "Бэлэн" ? d.cash - total : 0, createdAt: sale.createdAt.toISOString(), cashier: u.name,
    };
  });
}

/** POS QPay: нэхэмжлэх үүсгэж QR буцаана. Төлөгдсөн үед posPollQPay борлуулалтыг бүртгэнэ. */
export async function posStartQPay(input: z.input<typeof posSchema>) {
  return run("pos.use", async (u) => {
    const d = posSchema.parse({ ...input, method: "QPay" });
    const { lines, subtotal, discount, vat, total } = await pricePos(u, d);
    if (total <= 0) throw new UserError("Дүн 0-ээс их байх ёстой");
    try {
      const p = await startPayment(u.org.id, total, `${u.org.name} POS`, {
        kind: "pos", customer: d.customer || "Зочин", cashierId: u.id, cashierName: u.name, items: lines, subtotal, discount, vat,
      });
      return { payment: publicPayment(p), mock: qpayMock() };
    } catch (e) {
      if (e instanceof QPayError) throw new UserError(e.message, e.vars);
      throw e;
    }
  });
}

export async function posPollQPay(paymentId: string) {
  return run("pos.use", async (u) => {
    const owned = await db.payment.findFirst({ where: { id: paymentId, orgId: u.org.id, purpose: "pos" } });
    if (!owned) throw new UserError("Төлбөр олдсонгүй");
    const p = (await settlePayment(paymentId))!;
    let receipt: PosReceipt | null = null;
    if (p.status === "PAID" && p.saleId) {
      const sale = await db.sale.findUniqueOrThrow({ where: { id: p.saleId }, include: { items: true } });
      const payload = JSON.parse(p.payload) as { cashierName: string };
      receipt = {
        number: sale.number, items: sale.items.map((i) => ({ name: i.name, qty: i.qty, price: i.price })), subtotal: sale.subtotal,
        discount: sale.discount, vat: sale.vat, total: sale.total, method: "QPay", customer: sale.customer, change: 0,
        createdAt: sale.createdAt.toISOString(), cashier: payload.cashierName,
      };
    }
    return { payment: publicPayment(p), receipt };
  });
}

export async function posCancelQPay(paymentId: string) {
  return run("pos.use", async (u) => {
    const owned = await db.payment.findFirst({ where: { id: paymentId, orgId: u.org.id, purpose: "pos" } });
    if (!owned) throw new UserError("Төлбөр олдсонгүй");
    await expirePayment(paymentId, "CANCELLED");
  });
}

export async function posDevMarkPaid(paymentId: string) {
  return run("pos.use", async (u) => {
    const p = await db.payment.findFirst({ where: { id: paymentId, orgId: u.org.id } });
    if (p?.invoiceId) mockMarkPaid(p.invoiceId);
  });
}

export async function refundSale(id: string) {
  return run("sales.refund", async (u) => {
    const s = await db.sale.findFirst({ where: { id, orgId: u.org.id } });
    if (!s) throw new UserError("Гүйлгээ олдсонгүй");
    if (s.total < 0 || s.customer.startsWith("Буцаалт")) throw new UserError("Буцаалтыг дахин буцаах боломжгүй");
    if (await db.sale.findFirst({ where: { orgId: u.org.id, customer: `Буцаалт S-${s.number}` } })) throw new UserError("Аль хэдийн буцаагдсан");
    const last = await db.sale.findFirst({ where: { orgId: u.org.id }, orderBy: { number: "desc" } });
    await db.sale.create({
      data: {
        orgId: u.org.id, number: (last?.number ?? 500) + 1, channel: s.channel, method: s.method, customer: `Буцаалт S-${s.number}`,
        subtotal: -s.subtotal, discount: -s.discount, vat: -s.vat, total: -s.total, cashierId: u.id,
        items: { create: [{ name: `Буцаалт S-${s.number}`, qty: 1, price: -s.total }] },
      },
    });
    if (s.bookingId) await db.booking.update({ where: { id: s.bookingId }, data: { total: { decrement: s.total } } });
    await audit(u, u.org.id, "sale.refund", `S-${s.number} ${s.total}₮`);
  });
}

// ───────────── Каталог: аялал, POS бараа ─────────────

const tourSchema = z.object({
  title: z.string().trim().min(2, "Нэр оруулна уу"),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/, "URL нэр латин жижиг үсэг, тоо, зураас"),
  location: z.string().trim().min(2, "Байршил оруулна уу"),
  days: z.number().int().min(1).max(60),
  price: z.number().int().positive("Үнэ оруулна уу"),
  seats: z.number().int().min(1).max(500),
  category: z.enum(["Адал явдал", "Амралт", "Соёл", "Аялал"]),
  emoji: z.string().trim().min(1).max(4),
  gradient: z.string(),
  description: z.string().trim().min(10, "Тайлбар хамгийн багадаа 10 тэмдэгт"),
  includes: z.array(z.string().trim().min(1)).max(20),
  active: z.boolean(),
});

export async function saveTour(id: string | null, input: z.input<typeof tourSchema>) {
  return run("catalog.manage", async (u) => {
    const d = tourSchema.parse(input);
    const dup = await db.tour.findFirst({ where: { orgId: u.org.id, slug: d.slug, NOT: id ? { id } : undefined } });
    if (dup) throw new UserError("Энэ URL нэр давхцаж байна");
    const data = { ...d, includes: JSON.stringify(d.includes) };
    if (id) await db.tour.updateMany({ where: { id, orgId: u.org.id }, data });
    else await db.tour.create({ data: { ...data, orgId: u.org.id } });
    await audit(u, u.org.id, id ? "tour.update" : "tour.create", d.title);
  });
}

const posItemSchema = z.object({
  name: z.string().trim().min(1, "Нэр оруулна уу"),
  price: z.number().int().positive("Үнэ оруулна уу"),
  category: z.enum(["Хоол", "Ундаа", "Үйлчилгээ", "Бэлэг"]),
  emoji: z.string().trim().min(1).max(4),
  active: z.boolean(),
});

export async function savePosItem(id: string | null, input: z.input<typeof posItemSchema>) {
  return run("catalog.manage", async (u) => {
    const d = posItemSchema.parse(input);
    if (id) await db.posItem.updateMany({ where: { id, orgId: u.org.id }, data: d });
    else await db.posItem.create({ data: { ...d, orgId: u.org.id } });
    await audit(u, u.org.id, id ? "positem.update" : "positem.create", d.name);
  });
}

// ───────────── Баг (owner / admin / member) ─────────────

const memberSchema = z.object({
  name: z.string().trim().min(2, "Нэр оруулна уу"),
  email: z.string().trim().toLowerCase().email("И-мэйл буруу"),
  role: z.enum(["owner", "admin", "member"]),
  password: z.string().min(8, "Түр нууц үг 8+ тэмдэгт").optional().or(z.literal("")),
});

export async function addMember(input: z.input<typeof memberSchema>) {
  return run("team.manage", async (u) => {
    const d = memberSchema.parse(input);
    if (!canAssignRole(u.role, "member", d.role)) throw new UserError("Та энэ эрхийг олгох боломжгүй");
    let user = await db.user.findUnique({ where: { email: d.email } });
    if (user) {
      const exists = await db.membership.findUnique({ where: { userId_orgId: { userId: user.id, orgId: u.org.id } } });
      if (exists) throw new UserError("Энэ хэрэглэгч аль хэдийн багт байна");
    } else {
      if (!d.password) throw new UserError("Шинэ хэрэглэгчид түр нууц үг оруулна уу");
      user = await db.user.create({ data: { email: d.email, name: d.name, passwordHash: await hashPassword(d.password) } });
    }
    await db.membership.create({ data: { userId: user.id, orgId: u.org.id, role: d.role } });
    await audit(u, u.org.id, "team.add", `${d.email} (${d.role})`);
  });
}

export async function changeRole(membershipId: string, role: string) {
  return run("team.manage", async (u) => {
    const next = z.enum(["owner", "admin", "member"]).parse(role) as Role;
    const m = await db.membership.findFirst({ where: { id: membershipId, orgId: u.org.id }, include: { user: true } });
    if (!m) throw new UserError("Гишүүн олдсонгүй");
    if (m.userId === u.id) throw new UserError("Өөрийнхөө эрхийг өөрчлөх боломжгүй");
    if (!canAssignRole(u.role, m.role as Role, next)) throw new UserError("Та энэ гишүүний эрхийг өөрчлөх эрхгүй");
    if (m.role === "owner" && next !== "owner") {
      const owners = await db.membership.count({ where: { orgId: u.org.id, role: "owner" } });
      if (owners <= 1) throw new UserError("Байгууллагад хамгийн багадаа нэг эзэмшигч байх ёстой");
    }
    await db.membership.update({ where: { id: m.id }, data: { role: next } });
    await audit(u, u.org.id, "team.role", `${m.user.email}: ${m.role} → ${next}`);
  });
}

export async function removeMember(membershipId: string) {
  return run("team.manage", async (u) => {
    const m = await db.membership.findFirst({ where: { id: membershipId, orgId: u.org.id }, include: { user: true } });
    if (!m) throw new UserError("Гишүүн олдсонгүй");
    if (m.userId === u.id) throw new UserError("Өөрийгөө хасах боломжгүй");
    if (roleRank[m.role as Role] >= roleRank[u.role] && u.role !== "owner") throw new UserError("Та энэ гишүүнийг хасах эрхгүй");
    if (m.role === "owner" && (await db.membership.count({ where: { orgId: u.org.id, role: "owner" } })) <= 1)
      throw new UserError("Сүүлчийн эзэмшигчийг хасах боломжгүй");
    await db.membership.delete({ where: { id: m.id } });
    await db.session.deleteMany({ where: { userId: m.userId, orgId: u.org.id } }); // шууд гаргана
    await audit(u, u.org.id, "team.remove", m.user.email);
  });
}

// ───────────── Тохиргоо, багц ─────────────

export async function updateOrg(input: { name: string; vatPct: number }) {
  return run("settings.manage", async (u) => {
    const d = z.object({ name: z.string().trim().min(2, "Нэр оруулна уу"), vatPct: z.number().min(0).max(30) }).parse(input);
    await db.organization.update({ where: { id: u.org.id }, data: { name: d.name, vatRate: d.vatPct / 100 } });
    await audit(u, u.org.id, "org.update", `${d.name}, НӨАТ ${d.vatPct}%`);
  });
}

export async function changePlan(plan: string) {
  return run("billing.manage", async (u) => {
    const p = z.enum(["Starter", "Pro", "Enterprise"]).parse(plan);
    await db.organization.update({ where: { id: u.org.id }, data: { plan: p } });
    await audit(u, u.org.id, "billing.plan", `${u.org.plan} → ${p}`);
  });
}

export async function changePassword(input: { current: string; next: string }) {
  return run("dashboard.view", async (u) => {
    const { verifyPassword } = await import("@/lib/server/auth");
    const d = z.object({ current: z.string().min(1), next: z.string().min(8, "Шинэ нууц үг 8+ тэмдэгт") }).parse(input);
    const user = await db.user.findUniqueOrThrow({ where: { id: u.id } });
    if (!(await verifyPassword(d.current, user.passwordHash))) throw new UserError("Одоогийн нууц үг буруу");
    await db.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(d.next) } });
    // бусад төхөөрөмжөөс гаргана
    await db.session.deleteMany({ where: { userId: u.id, NOT: { id: u.sessionId } } });
    await audit(u, u.org.id, "auth.password", u.email);
  });
}
