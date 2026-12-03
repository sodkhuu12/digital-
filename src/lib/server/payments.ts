import "server-only";
import { db } from "./db";
import { audit } from "./auth";
import { cancelInvoice, checkInvoice, createInvoice } from "./qpay";
import { siteUrl } from "@/lib/site";

export const PAYMENT_TTL_MIN = 20;

export type ShopPayload = {
  kind: "shop";
  bookingIds: string[];
  customer: string;
  items: { name: string; qty: number; price: number }[];
};
export type PosPayload = {
  kind: "pos";
  customer: string;
  cashierId: string;
  cashierName: string;
  items: { name: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  vat: number;
};
type Payload = ShopPayload | PosPayload;

const appUrl = siteUrl;

export async function nextSaleNumber(tx: Pick<typeof db, "sale">, orgId: string) {
  const last = await tx.sale.findFirst({ where: { orgId }, orderBy: { number: "desc" }, select: { number: true } });
  return (last?.number ?? 500) + 1;
}

/** Payment бичлэг + QPay нэхэмжлэх үүсгэнэ */
export async function startPayment(orgId: string, amount: number, description: string, payload: Payload) {
  const payment = await db.payment.create({
    data: {
      orgId, purpose: payload.kind, amount, payload: JSON.stringify(payload),
      expiresAt: new Date(Date.now() + PAYMENT_TTL_MIN * 60_000),
    },
  });
  try {
    const inv = await createInvoice({
      senderInvoiceNo: payment.id,
      amount,
      description,
      callbackUrl: `${appUrl()}/api/qpay/callback?pid=${payment.id}`,
    });
    return await db.payment.update({
      where: { id: payment.id },
      data: { invoiceId: inv.invoiceId, qrText: inv.qrText, qrImage: inv.qrImage, shortUrl: inv.shortUrl, urls: JSON.stringify(inv.urls) },
    });
  } catch (e) {
    await db.payment.update({ where: { id: payment.id }, data: { status: "CANCELLED" } });
    throw e;
  }
}

/**
 * QPay-ээс төлбөрийг шалгаж, төлөгдсөн бол захиалга/борлуулалтыг нэг л удаа бүртгэнэ.
 * Callback, polling хоёулаа үүнийг дууддаг тул idempotent.
 */
export async function settlePayment(paymentId: string) {
  const p = await db.payment.findUnique({ where: { id: paymentId } });
  if (!p) return null;
  if (p.status !== "PENDING" || !p.invoiceId) return p;

  const check = await checkInvoice(p.invoiceId, p.amount);
  if (!check.paid) {
    if (p.expiresAt < new Date()) return expirePayment(p.id);
    return p;
  }

  const payload = JSON.parse(p.payload) as Payload;
  const settled = await db.$transaction(async (tx) => {
    // Зөвхөн PENDING-ийг PAID болгоно — зэрэг ирсэн callback/poll давхар бүртгэхгүй
    const claim = await tx.payment.updateMany({
      where: { id: p.id, status: "PENDING" },
      data: { status: "PAID", paidAt: new Date(), providerPaymentId: check.paymentId },
    });
    if (claim.count === 0) return null;

    const number = await nextSaleNumber(tx, p.orgId);
    const base = { orgId: p.orgId, number, method: "QPay", customer: payload.customer, total: p.amount };
    const sale =
      payload.kind === "shop"
        ? await tx.sale.create({ data: { ...base, channel: "Онлайн", subtotal: p.amount, items: { create: payload.items } } })
        : await tx.sale.create({
            data: { ...base, channel: "POS", subtotal: payload.subtotal, discount: payload.discount, vat: payload.vat, cashierId: payload.cashierId, items: { create: payload.items } },
          });

    if (payload.kind === "shop") {
      for (const id of payload.bookingIds) {
        const b = await tx.booking.findUnique({ where: { id } });
        if (!b) continue;
        await tx.booking.update({ where: { id }, data: { paid: b.total, status: "Баталгаажсан" } });
        if (b.total > b.paid)
          await tx.folioEntry.create({ data: { orgId: p.orgId, bookingId: id, kind: "payment", description: "Онлайн төлбөр", amount: b.total - b.paid, method: "QPay", userName: "QPay" } });
      }
    }
    return tx.payment.update({ where: { id: p.id }, data: { saleId: sale.id } });
  });

  if (settled) await audit(null, p.orgId, "qpay.paid", `${p.purpose} ${p.amount}₮ (${p.invoiceId})`);
  return settled ?? db.payment.findUnique({ where: { id: p.id } });
}

/** Хугацаа дууссан / цуцлагдсан төлбөр — онлайн захиалгын суудлыг чөлөөлнө */
export async function expirePayment(paymentId: string, status: "EXPIRED" | "CANCELLED" = "EXPIRED") {
  const p = await db.payment.findUnique({ where: { id: paymentId } });
  if (!p || p.status !== "PENDING") return p;
  const claim = await db.payment.updateMany({ where: { id: p.id, status: "PENDING" }, data: { status } });
  if (claim.count && p.purpose === "shop") {
    const payload = JSON.parse(p.payload) as ShopPayload;
    await db.booking.updateMany({ where: { id: { in: payload.bookingIds }, paid: 0 }, data: { status: "Цуцалсан" } });
    // Түр барьсан өрөөг чөлөөлнө
    const held = await db.booking.findMany({ where: { id: { in: payload.bookingIds }, roomId: { not: null }, status: "Цуцалсан" }, select: { roomId: true } });
    for (const { roomId } of held) {
      const other = await db.booking.count({ where: { roomId, status: { in: ["Хүлээгдэж буй", "Баталгаажсан", "Буудалласан"] } } });
      if (!other) await db.room.updateMany({ where: { id: roomId!, status: "Захиалгатай" }, data: { status: "Сул" } });
    }
  }
  if (claim.count && p.invoiceId) await cancelInvoice(p.invoiceId);
  return db.payment.findUnique({ where: { id: p.id } });
}

/** Хугацаа нь дууссан PENDING төлбөрүүдийг цэвэрлэнэ (суудал тооцохын өмнө дуудна) */
export async function sweepExpired(orgId: string) {
  const stale = await db.payment.findMany({ where: { orgId, status: "PENDING", expiresAt: { lt: new Date() } }, select: { id: true } });
  for (const s of stale) await settlePayment(s.id); // сүүлчийн удаа шалгаад, төлөгдөөгүй бол EXPIRED
}

export function publicPayment(p: { id: string; status: string; amount: number; qrImage: string | null; shortUrl: string | null; urls: string; expiresAt: Date }) {
  return {
    id: p.id,
    status: p.status as "PENDING" | "PAID" | "CANCELLED" | "EXPIRED",
    amount: p.amount,
    qrImage: p.qrImage ?? "",
    shortUrl: p.shortUrl ?? "",
    urls: JSON.parse(p.urls) as { name: string; description?: string; logo?: string; link: string }[],
    expiresAt: p.expiresAt.toISOString(),
  };
}
export type PublicPayment = ReturnType<typeof publicPayment>;
