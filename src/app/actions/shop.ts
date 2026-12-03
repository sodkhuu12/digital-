"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fmtDateTime } from "@/lib/data";
import { applyDiscount, eachNight, quoteRoom } from "@/lib/rates";
import { audit } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { expirePayment, publicPayment, settlePayment, startPayment, sweepExpired, type PublicPayment } from "@/lib/server/payments";
import { findPromo, nextBookingNumber, upsertGuest } from "@/lib/server/pms";
import { mockMarkPaid, qpayMock, QPayError } from "@/lib/server/qpay";
import { clientIp, isLimited, recordAttempt } from "@/lib/server/rate-limit";
import { freeRooms, searchStays, tourSeatsLeft, type StayOption } from "@/lib/server/shop";
import { getT } from "@/i18n/server";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const ulaanbaatarToday = () => fmtDateTime(new Date().toISOString()).slice(0, 10);

const lineSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("tour"), tourId: z.string(), qty: z.number().int().min(1).max(50), date }),
  z.object({
    kind: z.literal("room"), property: z.string().max(80), type: z.string().max(80), checkIn: date, checkOut: date,
    rooms: z.number().int().min(1).max(20), guests: z.number().int().min(1).max(100),
  }),
]);
export type ShopLine = z.infer<typeof lineSchema>;

const schema = z.object({
  slug: z.string(),
  lines: z.array(lineSchema).min(1, "Сагс хоосон байна").max(20),
  name: z.string().trim().min(2, "Нэрээ оруулна уу").max(80),
  email: z.string().trim().email("И-мэйл буруу"),
  phone: z.string().trim().regex(/^[+\d\s-]{6,}$/, "Утасны дугаар буруу"),
  country: z.string().max(40),
  arrival: z.string().max(40).default(""),
  note: z.string().max(500),
  promo: z.string().trim().max(30).default(""),
  agree: z.literal(true, { error: "Үйлчилгээний нөхцөлийг зөвшөөрнө үү" }),
});

export type CheckoutResult =
  | { ok: true; payment: PublicPayment; bookings: number[]; mock: boolean; discount: number }
  | { ok: false; error: string };

async function shopOrg(slug: string) {
  const s = z.string().max(40).safeParse(slug);
  return s.success ? db.organization.findUnique({ where: { slug: s.data } }) : null;
}

// ───────────── Нийтийн хайлт ─────────────

/** Өрөөний сул байдал: огноогоор */
export async function searchRooms(slug: string, checkIn: string, checkOut: string): Promise<{ ok: true; options: StayOption[]; nights: number } | { ok: false; error: string }> {
  const t = await getT();
  const org = await shopOrg(slug);
  if (!org) return { ok: false, error: t("Дэлгүүр олдсонгүй") };
  if (!date.safeParse(checkIn).success || !date.safeParse(checkOut).success || checkOut <= checkIn) return { ok: false, error: t("Огноогоо зөв сонгоно уу") };
  if (checkIn < ulaanbaatarToday()) return { ok: false, error: t("Өнгөрсөн огноо сонгох боломжгүй.") };
  const nights = eachNight(checkIn, checkOut).length;
  if (nights > 30) return { ok: false, error: t("Онлайнаар 30 хүртэл шөнө захиална") };
  await sweepExpired(org.id);
  return { ok: true, options: await searchStays(org.id, checkIn, checkOut), nights };
}

export async function tourAvailability(slug: string, tourId: string, day: string) {
  const org = await shopOrg(slug);
  if (!org || !date.safeParse(day).success) return null;
  const tour = await db.tour.findFirst({ where: { id: tourId, orgId: org.id, active: true } });
  if (!tour) return null;
  return tourSeatsLeft(tour.id, tour.seats, day);
}

export async function checkPromo(slug: string, code: string): Promise<{ ok: true; code: string; percent: number } | { ok: false; error: string }> {
  const t = await getT();
  const org = await shopOrg(slug);
  if (!org) return { ok: false, error: t("Дэлгүүр олдсонгүй") };
  const key = `promo:${await clientIp()}`;
  if (await isLimited([key], 20, 15)) return { ok: false, error: t("Олон удаа оролдлоо. Түр хүлээнэ үү.") };
  const p = await findPromo(org.id, String(code).slice(0, 30), ulaanbaatarToday());
  if (!p) {
    await recordAttempt([key]);
    return { ok: false, error: t("Урамшууллын код хүчингүй байна") };
  }
  return { ok: true, code: p.code, percent: p.percent };
}

// ───────────── Checkout ─────────────

/**
 * Нийтийн checkout: өрөө/суудлыг "Хүлээгдэж буй" захиалгаар 20 минут барьж, QPay нэхэмжлэх үүсгэнэ.
 * Үнийг (улирлын үнэ, урамшуулал) серверт дахин тооцно — клиентийн үнэд итгэхгүй.
 */
export async function shopCheckout(input: z.input<typeof schema>): Promise<CheckoutResult> {
  const tr = await getT();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: tr(parsed.error.issues[0].message) };
  const d = parsed.data;

  const org = await shopOrg(d.slug);
  if (!org) return { ok: false, error: tr("Дэлгүүр олдсонгүй") };
  // Өрөө/суудлыг хуурамч захиалгаар түгжихээс хамгаална
  const ipKey = `checkout:${await clientIp()}`;
  if (await isLimited([ipKey], 15, 60)) return { ok: false, error: tr("Хэт олон захиалга эхлүүллээ. Түр хүлээгээд дахин оролдоно уу.") };
  await recordAttempt([ipKey]);
  await sweepExpired(org.id);
  const today = ulaanbaatarToday();
  const promo = d.promo ? await findPromo(org.id, d.promo, today) : null;
  if (d.promo && !promo) return { ok: false, error: tr("Урамшууллын код хүчингүй байна") };

  try {
    const { bookingIds, numbers, items, total, discount } = await db.$transaction(async (tx) => {
      type Prepared = { name: string; nights: number; unit: number; qty: number; roomId: string | null; tourId: string | null; checkIn: string; checkOut: string; guests: number; total: number };
      const prepared: Prepared[] = [];
      const rules = await tx.ratePlan.findMany({ where: { orgId: org.id, active: true } });
      const usedRooms = new Set<string>();

      for (const l of d.lines) {
        if (l.kind === "tour") {
          const t = await tx.tour.findFirst({ where: { id: l.tourId, orgId: org.id, active: true } });
          if (!t) throw new QPayError("Аялал олдсонгүй эсвэл зарагдахгүй болсон");
          if (l.date < today) throw new QPayError("{title}: өнгөрсөн огноо сонгосон байна", { title: t.title });
          const booked = await tx.booking.aggregate({ _sum: { guests: true }, where: { tourId: t.id, checkIn: l.date, status: { not: "Цуцалсан" } } });
          const inCart = prepared.filter((p) => p.tourId === t.id && p.checkIn === l.date).reduce((a, p) => a + p.guests, 0);
          const left = t.seats - (booked._sum.guests ?? 0) - inCart;
          if (l.qty > left) throw new QPayError("{title} ({date}): {n} суудал үлдсэн", { title: t.title, date: l.date, n: Math.max(0, left) });
          const end = new Date(Date.parse(l.date) + t.days * 86_400_000).toISOString().slice(0, 10);
          prepared.push({ name: t.title, nights: 0, unit: t.price, qty: l.qty, roomId: null, tourId: t.id, checkIn: l.date, checkOut: end, guests: l.qty, total: t.price * l.qty });
        } else {
          if (l.checkIn < today || l.checkOut <= l.checkIn) throw new QPayError("Огноогоо зөв сонгоно уу");
          if (eachNight(l.checkIn, l.checkOut).length > 30) throw new QPayError("Онлайнаар 30 хүртэл шөнө захиална");
          const free = (await freeRooms(org.id, l.checkIn, l.checkOut, { property: l.property, type: l.type }, tx)).filter((r) => !usedRooms.has(r.id));
          if (free.length < l.rooms) throw new QPayError("{type}: энэ хугацаанд {n} өрөө сул байна", { type: l.type, n: free.length });
          const pick = free.slice(0, l.rooms);
          if (l.guests > pick.reduce((a, r) => a + r.capacity, 0)) throw new QPayError("{n} хүнд дор хаяж {r} өрөө хэрэгтэй", { n: l.guests, r: Math.ceil(l.guests / pick[0].capacity) });
          let left = l.guests;
          for (const r of pick) {
            usedRooms.add(r.id);
            const q = quoteRoom(r, l.checkIn, l.checkOut, rules);
            const g = Math.max(1, Math.min(r.capacity, left));
            left -= g;
            prepared.push({ name: `${r.type} · ${r.property}`, nights: q.nights.length, unit: q.total, qty: 1, roomId: r.id, tourId: null, checkIn: l.checkIn, checkOut: l.checkOut, guests: g, total: q.total });
          }
        }
      }

      const discounts = prepared.map((p) => (promo ? applyDiscount(p.total, promo.percent) : 0));
      const guestId = await upsertGuest(tx, org.id, { name: d.name, phone: d.phone, email: d.email });
      let n = await nextBookingNumber(tx, org.id);
      const bookingIds: string[] = [];
      const numbers: number[] = [];
      const note = [d.country, d.arrival && `Ирэх цаг: ${d.arrival}`, d.note, "QPay төлбөр хүлээгдэж буй"].filter(Boolean).join(" · ");
      // Нэг checkout-ын захиалгуудыг холбож, захиалга шалгахад хамт харуулна
      const groupName = prepared.length > 1 ? `Онлайн #${n}` : "";
      for (const [i, p] of prepared.entries()) {
        const b = await tx.booking.create({
          data: {
            orgId: org.id, number: n++, guest: d.name, phone: d.phone, email: d.email, guestId, tourId: p.tourId, roomId: p.roomId,
            checkIn: p.checkIn, checkOut: p.checkOut, guests: p.guests, total: p.total - discounts[i], discount: discounts[i], promoCode: promo?.code ?? "",
            paid: 0, status: "Хүлээгдэж буй", source: "Онлайн дэлгүүр", note, groupName,
          },
        });
        if (p.roomId) await tx.room.update({ where: { id: p.roomId }, data: { status: "Захиалгатай" } });
        bookingIds.push(b.id);
        numbers.push(b.number);
      }
      if (promo) await tx.promo.update({ where: { id: promo.id }, data: { uses: { increment: 1 } } });
      const discount = discounts.reduce((a, x) => a + x, 0);
      const total = prepared.reduce((a, p) => a + p.total, 0) - discount;
      // Борлуулалтын мөр: хөнгөлөлтийг шингээсэн нэгжийн үнэ (нийлбэр нь нийт дүнтэй тэнцүү)
      const items = prepared.map((p, i) =>
        p.roomId
          ? { name: `${p.name} (${p.nights} шөнө)`, qty: 1, price: p.total - discounts[i] }
          : { name: p.name, qty: 1, price: p.total - discounts[i] },
      );
      return { bookingIds, numbers, items, total, discount };
    }, { timeout: 20_000, maxWait: 10_000 });

    let payment;
    try {
      payment = await startPayment(org.id, total, `${org.name}: ${numbers.map((x) => `BK-${x}`).join(", ")}`, { kind: "shop", bookingIds, customer: d.name, items });
    } catch (e) {
      await db.booking.updateMany({ where: { id: { in: bookingIds } }, data: { status: "Цуцалсан" } });
      await releaseRooms(bookingIds);
      throw e;
    }
    await audit(null, org.id, "shop.order", `${numbers.map((x) => `BK-${x}`).join(", ")} ${d.name} ${total}₮ — QPay хүлээгдэж буй`);
    revalidatePath("/admin", "layout");
    return { ok: true, payment: publicPayment(payment), bookings: numbers, mock: qpayMock(), discount };
  } catch (e) {
    if (e instanceof QPayError) return { ok: false, error: tr(e.message, e.vars) };
    console.error(e);
    return { ok: false, error: tr("Төлбөр эхлүүлэхэд алдаа гарлаа. Дахин оролдоно уу.") };
  }
}

/** Цуцлагдсан онлайн захиалгын өрөөг сул болгоно (өөр идэвхтэй захиалга байхгүй бол) */
async function releaseRooms(bookingIds: string[]) {
  const bs = await db.booking.findMany({ where: { id: { in: bookingIds }, roomId: { not: null } }, select: { roomId: true } });
  for (const { roomId } of bs) {
    const other = await db.booking.count({ where: { roomId, status: { in: ["Хүлээгдэж буй", "Баталгаажсан", "Буудалласан"] } } });
    if (!other) await db.room.updateMany({ where: { id: roomId!, status: "Захиалгатай" }, data: { status: "Сул" } });
  }
}

/** Хуудас 3 секунд тутам дуудна. payment id нь таамаглах боломжгүй cuid. */
export async function pollShopPayment(id: string): Promise<PublicPayment | null> {
  const p = await settlePayment(z.string().min(10).parse(id));
  if (p?.status === "PAID") revalidatePath("/admin", "layout");
  return p ? publicPayment(p) : null;
}

export async function cancelShopPayment(id: string) {
  const p = await db.payment.findUnique({ where: { id: z.string().min(10).parse(id) } });
  if (!p || p.purpose !== "shop") return null;
  const r = await expirePayment(id, "CANCELLED");
  revalidatePath("/admin", "layout");
  return r ? publicPayment(r) : null;
}

/** Зөвхөн QPAY_MOCK=1 локал хөгжүүлэлтэд — QPay апп-аар төлсөнтэй адил */
export async function devMarkPaid(id: string) {
  if (!qpayMock()) return;
  const p = await db.payment.findUnique({ where: { id } });
  if (!p?.invoiceId) return;
  mockMarkPaid(p.invoiceId);
}

// ───────────── Захиалга шалгах ─────────────

export type OrderView = {
  number: number; guest: string; status: string; label: string; checkIn: string; checkOut: string; guests: number;
  total: number; paid: number; discount: number; kind: "room" | "tour";
};

/** Захиалгын дугаар + утасны дугаараар шалгана (утасны сүүлийн 6 орон тохирох ёстой) */
export async function lookupOrder(slug: string, number: string, phone: string): Promise<{ ok: true; orders: OrderView[] } | { ok: false; error: string }> {
  const t = await getT();
  const org = await shopOrg(slug);
  if (!org) return { ok: false, error: t("Дэлгүүр олдсонгүй") };
  const key = `lookup:${await clientIp()}`;
  if (await isLimited([key], 10, 15)) return { ok: false, error: t("Олон удаа оролдлоо. Түр хүлээнэ үү.") };
  const num = Number(String(number).replace(/\D/g, ""));
  const digits = String(phone).replace(/\D/g, "");
  if (!num || digits.length < 6) return { ok: false, error: t("Захиалгын дугаар, утсаа оруулна уу") };
  const first = await db.booking.findFirst({ where: { orgId: org.id, number: num } });
  if (!first || first.phone.replace(/\D/g, "").slice(-6) !== digits.slice(-6)) {
    await recordAttempt([key]);
    return { ok: false, error: t("Захиалга олдсонгүй. Дугаар, утсаа шалгана уу.") };
  }
  const related = await db.booking.findMany({
    where: first.groupName.startsWith("Онлайн #") ? { orgId: org.id, groupName: first.groupName, phone: first.phone } : { id: first.id },
    include: { room: true, tour: true },
    orderBy: { number: "asc" },
  });
  return {
    ok: true,
    orders: related.map((b) => ({
      number: b.number, guest: b.guest, status: b.status, checkIn: b.checkIn, checkOut: b.checkOut, guests: b.guests,
      total: b.total, paid: b.paid, discount: b.discount, kind: b.roomId ? "room" : "tour",
      label: b.room ? `${b.room.type} · ${b.room.property}` : b.tour?.title ?? "—",
    })),
  };
}
