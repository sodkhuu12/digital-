"use server";

import { upsertGuest } from "@/lib/server/pms";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fmtDateTime } from "@/lib/data";
import { audit } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { expirePayment, publicPayment, settlePayment, startPayment, sweepExpired, type PublicPayment } from "@/lib/server/payments";
import { mockMarkPaid, qpayMock, QPayError } from "@/lib/server/qpay";
import { getT } from "@/i18n/server";

const schema = z.object({
  slug: z.string(),
  lines: z
    .array(z.object({ tourId: z.string(), qty: z.number().int().min(1).max(50), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
    .min(1, "Сагс хоосон байна")
    .max(20),
  name: z.string().trim().min(2, "Нэрээ оруулна уу").max(80),
  email: z.string().trim().email("И-мэйл буруу"),
  phone: z.string().trim().regex(/^[+\d\s-]{6,}$/, "Утасны дугаар буруу"),
  country: z.string().max(40),
  note: z.string().max(500),
  agree: z.literal(true, { error: "Үйлчилгээний нөхцөлийг зөвшөөрнө үү" }),
});

export type CheckoutResult =
  | { ok: true; payment: PublicPayment; bookings: number[]; mock: boolean }
  | { ok: false; error: string };

/**
 * Нийтийн checkout: суудлыг "Хүлээгдэж буй" захиалгаар түр барьж, QPay нэхэмжлэх үүсгэнэ.
 * Төлбөр баталгаажвал settlePayment захиалгыг баталгаажуулж борлуулалт бүртгэнэ.
 */
export async function shopCheckout(input: z.input<typeof schema>): Promise<CheckoutResult> {
  const tr = await getT();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: tr(parsed.error.issues[0].message) };
  const d = parsed.data;

  const org = await db.organization.findUnique({ where: { slug: d.slug } });
  if (!org) return { ok: false, error: tr("Дэлгүүр олдсонгүй") };
  await sweepExpired(org.id);
  const today = fmtDateTime(new Date().toISOString()).slice(0, 10);

  try {
    const { bookingIds, numbers, items, total } = await db.$transaction(async (tx) => {
      const tours = await tx.tour.findMany({ where: { orgId: org.id, active: true, id: { in: d.lines.map((l) => l.tourId) } } });
      let total = 0;
      const prepared = [];
      for (const l of d.lines) {
        const t = tours.find((x) => x.id === l.tourId);
        if (!t) throw new QPayError("Аялал олдсонгүй эсвэл зарагдахгүй болсон");
        if (l.date < today) throw new QPayError("{title}: өнгөрсөн огноо сонгосон байна", { title: t.title });
        const booked = await tx.booking.aggregate({ _sum: { guests: true }, where: { tourId: t.id, checkIn: l.date, status: { not: "Цуцалсан" } } });
        const left = t.seats - (booked._sum.guests ?? 0);
        if (l.qty > left) throw new QPayError("{title} ({date}): {n} суудал үлдсэн", { title: t.title, date: l.date, n: Math.max(0, left) });
        total += t.price * l.qty;
        prepared.push({ t, l, end: new Date(Date.parse(l.date) + t.days * 86_400_000).toISOString().slice(0, 10) });
      }
      const last = await tx.booking.findFirst({ where: { orgId: org.id }, orderBy: { number: "desc" } });
      let n = last?.number ?? 1000;
      const bookingIds: string[] = [];
      const numbers: number[] = [];
      const guestId = await upsertGuest(tx, org.id, { name: d.name, phone: d.phone, email: d.email });
      for (const { t, l, end } of prepared) {
        const b = await tx.booking.create({
          data: {
            orgId: org.id, number: ++n, guest: d.name, phone: d.phone, email: d.email, guestId, tourId: t.id, checkIn: l.date, checkOut: end,
            guests: l.qty, total: t.price * l.qty, paid: 0, status: "Хүлээгдэж буй", source: "Онлайн дэлгүүр",
            note: [d.country, d.note, "QPay төлбөр хүлээгдэж буй"].filter(Boolean).join(" · "),
          },
        });
        bookingIds.push(b.id);
        numbers.push(b.number);
      }
      return { bookingIds, numbers, total, items: prepared.map(({ t, l }) => ({ name: t.title, qty: l.qty, price: t.price })) };
    });

    let payment;
    try {
      payment = await startPayment(org.id, total, `${org.name}: ${numbers.map((x) => `BK-${x}`).join(", ")}`, {
        kind: "shop", bookingIds, customer: d.name, items,
      });
    } catch (e) {
      await db.booking.updateMany({ where: { id: { in: bookingIds } }, data: { status: "Цуцалсан" } });
      throw e;
    }
    await audit(null, org.id, "shop.order", `${numbers.map((x) => `BK-${x}`).join(", ")} ${d.name} ${total}₮ — QPay хүлээгдэж буй`);
    revalidatePath("/admin", "layout");
    return { ok: true, payment: publicPayment(payment), bookings: numbers, mock: qpayMock() };
  } catch (e) {
    if (e instanceof QPayError) return { ok: false, error: tr(e.message, e.vars) };
    console.error(e);
    return { ok: false, error: tr("Төлбөр эхлүүлэхэд алдаа гарлаа. Дахин оролдоно уу.") };
  }
}

/** Хуудас 3-5 секунд тутам дуудна. payment id нь таамаглах боломжгүй cuid. */
export async function pollShopPayment(id: string): Promise<PublicPayment | null> {
  const p = await settlePayment(z.string().min(10).parse(id));
  if (p?.status === "PAID") revalidatePath("/admin", "layout");
  return p ? publicPayment(p) : null;
}

export async function cancelShopPayment(id: string) {
  const p = await db.payment.findUnique({ where: { id } });
  if (!p || p.purpose !== "shop") return null;
  const r = await expirePayment(id, "CANCELLED");
  revalidatePath("/admin", "layout");
  return r ? publicPayment(r) : null;
}

/** Зөвхөн QPAY_MOCK=1 локал хөгжүүлэлтэд — QPay апп-аар төлсөнтэй адил */
export async function devMarkPaid(id: string) {
  const p = await db.payment.findUnique({ where: { id } });
  if (!p?.invoiceId) return;
  mockMarkPaid(p.invoiceId);
}
