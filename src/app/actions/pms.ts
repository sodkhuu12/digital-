"use server";

import { z } from "zod";
import { run, UserError } from "@/lib/server/action";
import { audit } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ACTIVE_BOOKING, findOverlap, roomQuote, upsertGuest } from "@/lib/server/pms";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Огноо буруу");
const money = z.number().int().min(0, "Дүн буруу");
const METHODS = ["Бэлэн", "Карт", "Шилжүүлэг", "QPay"] as const;

async function ownBooking(orgId: string, id: string) {
  const b = await db.booking.findFirst({ where: { id, orgId }, include: { room: true, folio: true } });
  if (!b) throw new UserError("Захиалга олдсонгүй");
  return b;
}

// ───────────── Захиалга засах, өрөө шилжүүлэх ─────────────

const editSchema = z
  .object({
    guest: z.string().trim().min(2, "Зочны нэрийг оруулна уу"),
    phone: z.string().trim().regex(/^[+\d\s-]{6,}$/, "Утасны дугаар буруу"),
    email: z.union([z.literal(""), z.string().email("И-мэйл буруу")]),
    checkIn: date,
    checkOut: date,
    guests: z.number().int().min(1).max(500),
    note: z.string().max(500).default(""),
    groupName: z.string().trim().max(80).default(""),
  })
  .refine((d) => d.checkOut > d.checkIn, "Гарах огноо ирэх огнооноос хойно байх ёстой");

/** Захиалга засах: огноо өөрчлөгдвөл байрны төлбөрийг дахин тооцно (нэмэлт үйлчилгээ хэвээр) */
export async function updateBooking(id: string, input: z.input<typeof editSchema>) {
  return run("bookings.manage", async (u) => {
    const d = editSchema.parse(input);
    const b = await ownBooking(u.org.id, id);
    if (!ACTIVE_BOOKING.includes(b.status)) throw new UserError("Дууссан эсвэл цуцалсан захиалгыг засах боломжгүй");
    let total = b.total;
    if (b.room && (d.checkIn !== b.checkIn || d.checkOut !== b.checkOut)) {
      const overlap = await findOverlap(b.room.id, d.checkIn, d.checkOut, b.id);
      if (overlap) throw new UserError("Өрөө {room} энэ хугацаанд захиалгатай байна (#{booking})", { room: b.room.number, booking: overlap.number });
      const extras = b.folio.filter((f) => f.kind === "charge").reduce((a, f) => a + f.amount, 0);
      const q = await roomQuote(u.org.id, b.room, d.checkIn, d.checkOut);
      const discount = b.promoCode && b.total - extras > 0 ? Math.round((q.total * b.discount) / (b.total - extras + b.discount)) : 0;
      total = q.total - discount + extras;
      if (total < b.paid) throw new UserError("Шинэ дүн төлсөн дүнгээс бага байна. Эхлээд буцаалт хийнэ үү.");
    }
    if (b.room && d.guests > b.room.capacity) throw new UserError("Энэ өрөө {n} хүний багтаамжтай", { n: b.room.capacity });
    const guestId = await upsertGuest(db, u.org.id, { name: d.guest, phone: d.phone, email: d.email });
    await db.booking.update({ where: { id }, data: { ...d, guestId, total } });
    await audit(u, u.org.id, "booking.update", `#${b.number} ${d.checkIn} → ${d.checkOut}`);
  });
}

export async function moveRoom(bookingId: string, roomId: string) {
  return run("bookings.manage", async (u) => {
    const b = await ownBooking(u.org.id, bookingId);
    if (!b.room) throw new UserError("Энэ захиалга өрөөгүй байна");
    if (!ACTIVE_BOOKING.includes(b.status)) throw new UserError("Дууссан эсвэл цуцалсан захиалгыг засах боломжгүй");
    const room = await db.room.findFirst({ where: { id: roomId, orgId: u.org.id } });
    if (!room || room.id === b.room.id) throw new UserError("Өрөө сонгоно уу");
    if (b.guests > room.capacity) throw new UserError("Энэ өрөө {n} хүний багтаамжтай", { n: room.capacity });
    if (room.status === "Засвар") throw new UserError("Өрөө засвартай байна");
    const overlap = await findOverlap(room.id, b.checkIn, b.checkOut, b.id);
    if (overlap) throw new UserError("Өрөө {room} энэ хугацаанд захиалгатай байна (#{booking})", { room: room.number, booking: overlap.number });
    const inHouse = b.status === "Буудалласан";
    await db.$transaction([
      db.booking.update({ where: { id: b.id }, data: { roomId: room.id } }),
      db.room.update({ where: { id: room.id }, data: { status: "Захиалгатай" } }),
      db.room.update({
        where: { id: b.room.id },
        data: inHouse ? { status: "Цэвэрлэгээ", hkStatus: "Бохир", hkUpdatedAt: new Date() } : { status: "Сул" },
      }),
    ]);
    await audit(u, u.org.id, "booking.move", `#${b.number}: ${b.room.number} → ${room.number}`);
  });
}

// ───────────── Folio: нэмэлт төлбөр, буцаалт ─────────────

export async function addFolioCharge(bookingId: string, input: { description: string; amount: number }) {
  return run("folio.manage", async (u) => {
    const d = z.object({ description: z.string().trim().min(2, "Тайлбар оруулна уу").max(120), amount: money.positive("Дүн буруу") }).parse(input);
    const b = await ownBooking(u.org.id, bookingId);
    if (b.status === "Цуцалсан") throw new UserError("Цуцалсан захиалгад нэмэх боломжгүй");
    await db.$transaction([
      db.booking.update({ where: { id: b.id }, data: { total: { increment: d.amount } } }),
      db.folioEntry.create({ data: { orgId: u.org.id, bookingId: b.id, kind: "charge", description: d.description, amount: d.amount, userName: u.name } }),
    ]);
    await audit(u, u.org.id, "folio.charge", `#${b.number}: ${d.description} ${d.amount}₮`);
  });
}

export async function refundBooking(bookingId: string, input: { amount: number; method: string; reason: string }) {
  return run("sales.refund", async (u) => {
    const d = z.object({ amount: money.positive("Дүн буруу"), method: z.enum(METHODS), reason: z.string().trim().min(2, "Шалтгаан оруулна уу").max(120) }).parse(input);
    const b = await ownBooking(u.org.id, bookingId);
    if (d.amount > b.paid) throw new UserError("Буцаах дүн төлсөн дүнгээс их байна");
    await db.$transaction([
      db.booking.update({ where: { id: b.id }, data: { paid: { decrement: d.amount } } }),
      db.folioEntry.create({ data: { orgId: u.org.id, bookingId: b.id, kind: "refund", description: d.reason, amount: d.amount, method: d.method, userName: u.name } }),
    ]);
    await audit(u, u.org.id, "folio.refund", `#${b.number}: -${d.amount}₮ (${d.reason})`);
  });
}

/** Цуцлах: өрөөг чөлөөлж, сонговол хураамж нэмнэ */
export async function cancelBooking(bookingId: string, fee: number) {
  return run("bookings.manage", async (u) => {
    const f = money.parse(fee);
    const b = await ownBooking(u.org.id, bookingId);
    if (!["Хүлээгдэж буй", "Баталгаажсан"].includes(b.status)) throw new UserError("Зөвхөн ирээгүй захиалгыг цуцална");
    await db.$transaction(async (tx) => {
      await tx.booking.update({ where: { id: b.id }, data: { status: "Цуцалсан", total: f } }); // төлсөн дүн хураамжаас их бол илүүг буцаана
      if (f > 0) await tx.folioEntry.create({ data: { orgId: u.org.id, bookingId: b.id, kind: "charge", description: "Цуцлалтын хураамж", amount: f, userName: u.name } });
      if (b.roomId) await tx.room.update({ where: { id: b.roomId }, data: { status: "Сул" } });
    });
    await audit(u, u.org.id, "booking.cancel", `#${b.number}${f ? ` (${f}₮)` : ""}`);
  });
}

// ───────────── Зочин (CRM) ─────────────

const guestSchema = z.object({
  name: z.string().trim().min(2, "Нэр оруулна уу"),
  phone: z.string().trim().regex(/^[+\d\s-]{6,}$/, "Утасны дугаар буруу"),
  email: z.union([z.literal(""), z.string().trim().email("И-мэйл буруу")]),
  country: z.string().trim().max(60).default(""),
  document: z.string().trim().max(40).default(""),
  preferences: z.string().trim().max(500).default(""),
  notes: z.string().trim().max(1000).default(""),
  vip: z.boolean().default(false),
});

export async function saveGuest(id: string | null, input: z.input<typeof guestSchema>) {
  return run("guests.manage", async (u) => {
    const d = guestSchema.parse(input);
    const phone = d.phone.replace(/\s+/g, "");
    const dup = await db.guest.findFirst({ where: { orgId: u.org.id, phone, NOT: id ? { id } : undefined } });
    if (dup) throw new UserError("Энэ утасны дугаартай зочин бүртгэлтэй байна");
    if (id) {
      const r = await db.guest.updateMany({ where: { id, orgId: u.org.id }, data: { ...d, phone } });
      if (!r.count) throw new UserError("Зочин олдсонгүй");
    } else await db.guest.create({ data: { ...d, phone, orgId: u.org.id } });
    await audit(u, u.org.id, id ? "guest.update" : "guest.create", d.name);
  });
}

// ───────────── Housekeeping ─────────────

export async function setHousekeeping(roomIds: string[], input: { hkStatus?: string; hkAssignee?: string; hkNote?: string }) {
  return run("housekeeping.manage", async (u) => {
    const d = z
      .object({ hkStatus: z.enum(["Цэвэр", "Бохир", "Шалгах"]).optional(), hkAssignee: z.string().trim().max(60).optional(), hkNote: z.string().trim().max(200).optional() })
      .parse(input);
    const rooms = await db.room.findMany({ where: { id: { in: roomIds }, orgId: u.org.id } });
    if (!rooms.length) throw new UserError("Өрөө олдсонгүй");
    for (const r of rooms) {
      // Цэвэрлэгээ дууссан өрөө дахин сул болно
      const status = d.hkStatus === "Цэвэр" && r.status === "Цэвэрлэгээ" ? "Сул" : d.hkStatus === "Бохир" && r.status === "Сул" ? "Цэвэрлэгээ" : r.status;
      await db.room.update({ where: { id: r.id }, data: { ...d, status, hkUpdatedAt: new Date() } });
    }
    await audit(u, u.org.id, "hk.update", `${rooms.map((r) => r.number).join(", ")}${d.hkStatus ? ` → ${d.hkStatus}` : ""}`);
  });
}

// ───────────── Засвар (Maintenance) ─────────────

const ticketSchema = z.object({
  roomId: z.string().optional().or(z.literal("")),
  title: z.string().trim().min(3, "Гарчиг оруулна уу").max(120),
  description: z.string().trim().max(1000).default(""),
  priority: z.enum(["Бага", "Энгийн", "Яаралтай"]),
  assignee: z.string().trim().max(60).default(""),
  cost: money.default(0),
  blocksRoom: z.boolean().default(false),
});

export async function saveTicket(id: string | null, input: z.input<typeof ticketSchema>) {
  return run("maintenance.manage", async (u) => {
    const d = ticketSchema.parse(input);
    const roomId = d.roomId || null;
    if (roomId && !(await db.room.findFirst({ where: { id: roomId, orgId: u.org.id } }))) throw new UserError("Өрөө олдсонгүй");
    const data = { ...d, roomId };
    if (id) {
      const r = await db.maintenanceTicket.updateMany({ where: { id, orgId: u.org.id }, data });
      if (!r.count) throw new UserError("Бүртгэл олдсонгүй");
    } else await db.maintenanceTicket.create({ data: { ...data, orgId: u.org.id } });
    if (roomId && d.blocksRoom) await db.room.update({ where: { id: roomId }, data: { status: "Засвар" } });
    await audit(u, u.org.id, id ? "ticket.update" : "ticket.create", d.title);
  });
}

export async function setTicketStatus(id: string, status: string) {
  return run("maintenance.manage", async (u) => {
    const s = z.enum(["Нээлттэй", "Хийгдэж буй", "Дууссан"]).parse(status);
    const tk = await db.maintenanceTicket.findFirst({ where: { id, orgId: u.org.id }, include: { room: true } });
    if (!tk) throw new UserError("Бүртгэл олдсонгүй");
    await db.maintenanceTicket.update({ where: { id }, data: { status: s, resolvedAt: s === "Дууссан" ? new Date() : null } });
    // Засвар дуусахад өрөөг шалгуулахаар буцаана
    if (s === "Дууссан" && tk.room?.status === "Засвар") {
      const open = await db.maintenanceTicket.count({ where: { roomId: tk.room.id, blocksRoom: true, status: { not: "Дууссан" } } });
      if (!open) await db.room.update({ where: { id: tk.room.id }, data: { status: "Сул", hkStatus: "Шалгах", hkUpdatedAt: new Date() } });
    }
    await audit(u, u.org.id, "ticket.status", `${tk.title} → ${s}`);
  });
}

// ───────────── Үнэ, урамшуулал ─────────────

const rateSchema = z
  .object({
    name: z.string().trim().min(2, "Нэр оруулна уу").max(60),
    roomType: z.string().trim().min(1),
    startDate: date,
    endDate: date,
    price: money.positive("Үнэ оруулна уу"),
    includes: z.string().trim().max(200).default(""),
    active: z.boolean().default(true),
  })
  .refine((d) => d.endDate >= d.startDate, "Дуусах огноо эхлэхээс өмнө байна");

export async function saveRatePlan(id: string | null, input: z.input<typeof rateSchema>) {
  return run("rates.manage", async (u) => {
    const d = rateSchema.parse(input);
    if (id) await db.ratePlan.updateMany({ where: { id, orgId: u.org.id }, data: d });
    else await db.ratePlan.create({ data: { ...d, orgId: u.org.id } });
    await audit(u, u.org.id, id ? "rate.update" : "rate.create", `${d.name} ${d.startDate}–${d.endDate}`);
  });
}

export async function deleteRatePlan(id: string) {
  return run("rates.manage", async (u) => {
    await db.ratePlan.deleteMany({ where: { id, orgId: u.org.id } });
    await audit(u, u.org.id, "rate.delete", id);
  });
}

const promoSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,20}$/, "Код 3-20 латин том үсэг, тоо"),
  percent: z.number().int().min(1).max(100),
  validTo: z.union([z.literal(""), date]).default(""),
  active: z.boolean().default(true),
});

export async function savePromo(id: string | null, input: z.input<typeof promoSchema>) {
  return run("rates.manage", async (u) => {
    const d = promoSchema.parse(input);
    const dup = await db.promo.findFirst({ where: { orgId: u.org.id, code: d.code, NOT: id ? { id } : undefined } });
    if (dup) throw new UserError("Энэ код аль хэдийн байна");
    if (id) await db.promo.updateMany({ where: { id, orgId: u.org.id }, data: d });
    else await db.promo.create({ data: { ...d, orgId: u.org.id } });
    await audit(u, u.org.id, id ? "promo.update" : "promo.create", `${d.code} ${d.percent}%`);
  });
}

export async function deletePromo(id: string) {
  return run("rates.manage", async (u) => {
    await db.promo.deleteMany({ where: { id, orgId: u.org.id } });
    await audit(u, u.org.id, "promo.delete", id);
  });
}

// ───────────── Агуулах ─────────────

const itemSchema = z.object({
  name: z.string().trim().min(2, "Нэр оруулна уу").max(80),
  category: z.string().trim().min(1).max(40),
  unit: z.string().trim().min(1).max(12),
  minQty: z.number().min(0),
  cost: money,
});

export async function saveInventoryItem(id: string | null, input: z.input<typeof itemSchema> & { qty?: number }) {
  return run("inventory.manage", async (u) => {
    const d = itemSchema.parse(input);
    if (id) await db.inventoryItem.updateMany({ where: { id, orgId: u.org.id }, data: d });
    else {
      const qty = z.number().min(0).parse(input.qty ?? 0);
      const it = await db.inventoryItem.create({ data: { ...d, qty, orgId: u.org.id } });
      if (qty > 0) await db.stockMove.create({ data: { orgId: u.org.id, itemId: it.id, type: "in", qty, note: "Эхний үлдэгдэл", userName: u.name } });
    }
    await audit(u, u.org.id, id ? "stock.item.update" : "stock.item.create", d.name);
  });
}

export async function deleteInventoryItem(id: string) {
  return run("inventory.manage", async (u) => {
    const it = await db.inventoryItem.findFirst({ where: { id, orgId: u.org.id } });
    if (!it) throw new UserError("Бараа олдсонгүй");
    await db.inventoryItem.delete({ where: { id } });
    await audit(u, u.org.id, "stock.item.delete", it.name);
  });
}

/** Орлого (in), зарлага (out), тооллогын засвар (adjust = шинэ үлдэгдэл) */
export async function moveStock(itemId: string, input: { type: string; qty: number; note: string }) {
  return run("inventory.use", async (u) => {
    const d = z.object({ type: z.enum(["in", "out", "adjust"]), qty: z.number().min(0), note: z.string().trim().max(120).default("") }).parse(input);
    if (d.type !== "out" && u.role === "member") throw new UserError("Танд энэ үйлдлийг хийх эрх байхгүй");
    if (d.type !== "adjust" && d.qty <= 0) throw new UserError("Тоо хэмжээ оруулна уу");
    const it = await db.inventoryItem.findFirst({ where: { id: itemId, orgId: u.org.id } });
    if (!it) throw new UserError("Бараа олдсонгүй");
    const next = d.type === "in" ? it.qty + d.qty : d.type === "out" ? it.qty - d.qty : d.qty;
    if (next < 0) throw new UserError("Үлдэгдэл хүрэлцэхгүй байна ({n} {unit})", { n: it.qty, unit: it.unit });
    await db.$transaction([
      db.inventoryItem.update({ where: { id: it.id }, data: { qty: next } }),
      db.stockMove.create({ data: { orgId: u.org.id, itemId: it.id, type: d.type, qty: d.type === "adjust" ? next - it.qty : d.qty, note: d.note, userName: u.name } }),
    ]);
    await audit(u, u.org.id, `stock.${d.type}`, `${it.name}: ${d.qty} ${it.unit}`);
  });
}

// ───────────── Зардал ─────────────

const expenseSchema = z.object({
  date,
  category: z.enum(["Цалин", "Хүнс", "Ашиглалт", "Засвар", "Маркетинг", "Түрээс", "Татвар", "Бусад"]),
  description: z.string().trim().min(2, "Тайлбар оруулна уу").max(120),
  amount: money.positive("Дүн буруу"),
});

export async function saveExpense(input: z.input<typeof expenseSchema>) {
  return run("expenses.manage", async (u) => {
    const d = expenseSchema.parse(input);
    await db.expense.create({ data: { ...d, orgId: u.org.id, userName: u.name } });
    await audit(u, u.org.id, "expense.create", `${d.category}: ${d.amount}₮`);
  });
}

export async function deleteExpense(id: string) {
  return run("expenses.manage", async (u) => {
    await db.expense.deleteMany({ where: { id, orgId: u.org.id } });
    await audit(u, u.org.id, "expense.delete", id);
  });
}

// ───────────── Тохиргоо: байгууллага, салбар, албан тушаал ─────────────

const orgSchema = z.object({
  name: z.string().trim().min(2, "Нэр оруулна уу"),
  vatPct: z.number().min(0).max(30),
  currency: z.enum(["MNT", "USD", "EUR", "CNY", "KRW"]),
  phone: z.string().trim().max(40).default(""),
  email: z.union([z.literal(""), z.string().trim().email("И-мэйл буруу")]),
  address: z.string().trim().max(200).default(""),
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/, "Цаг буруу"),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/, "Цаг буруу"),
});

export async function updateOrgDetails(input: z.input<typeof orgSchema>) {
  return run("settings.manage", async (u) => {
    const { vatPct, ...d } = orgSchema.parse(input);
    await db.organization.update({ where: { id: u.org.id }, data: { ...d, vatRate: vatPct / 100 } });
    await audit(u, u.org.id, "org.update", `${d.name}, НӨАТ ${vatPct}%, ${d.currency}`);
  });
}

/** Салбар (байршил) нэр солих — тухайн салбарын бүх өрөөнд үйлчилнэ */
export async function renameProperty(from: string, to: string) {
  return run("settings.manage", async (u) => {
    const name = z.string().trim().min(2, "Нэр оруулна уу").max(60).parse(to);
    const r = await db.room.updateMany({ where: { orgId: u.org.id, property: from }, data: { property: name } });
    if (!r.count) throw new UserError("Салбар олдсонгүй");
    await audit(u, u.org.id, "property.rename", `${from} → ${name}`);
  });
}

export async function setMemberTitle(membershipId: string, title: string) {
  return run("team.manage", async (u) => {
    const v = z.string().trim().max(60).parse(title);
    const r = await db.membership.updateMany({ where: { id: membershipId, orgId: u.org.id }, data: { title: v } });
    if (!r.count) throw new UserError("Гишүүн олдсонгүй");
    await audit(u, u.org.id, "team.title", v);
  });
}
