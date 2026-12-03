import "server-only";
import QRCode from "qrcode";

/**
 * QPay Merchant API v2 клиент.
 * Баримт: https://developer.qpay.mn/mn/docs/merchant?version=2.0.0
 *  - POST /v2/auth/token   (Basic client_id:client_secret) → access_token, expires_in (Unix секунд, үлдсэн хугацаа биш)
 *  - POST /v2/invoice      → нэхэмжлэх, QR
 *  - POST /v2/payment/check → төлөгдсөн эсэх (callback ирсний дараа заавал шалгана)
 *  - DELETE /v2/invoice/{id} → цуцлах
 *
 * QPAY_MOCK=1 үед гадагш хүсэлт явуулахгүй (зөвхөн локал хөгжүүлэлтэд).
 */

const cfg = () => ({
  baseUrl: (process.env.QPAY_BASE_URL ?? "https://merchant.qpay.mn").replace(/\/$/, ""),
  clientId: process.env.QPAY_CLIENT_ID ?? "",
  clientSecret: process.env.QPAY_CLIENT_SECRET ?? "",
  invoiceCode: process.env.QPAY_INVOICE_CODE ?? "",
  mock: process.env.QPAY_MOCK === "1" && process.env.NODE_ENV !== "production",
});

export const qpayEnabled = () => {
  const c = cfg();
  return c.mock || !!(c.clientId && c.clientSecret && c.invoiceCode);
};
export const qpayMock = () => cfg().mock;

/** message нь монгол эх түлхүүр; дуудагч t(e.message, e.vars)-аар орчуулна */
export class QPayError extends Error {
  constructor(message: string, readonly vars?: Record<string, string | number>) {
    super(message);
  }
}

// Токеныг санах ойд кэшлэнэ (DB, хөтөчид хадгалахгүй)
let token: { value: string; exp: number } | null = null;

async function getToken(force = false) {
  const c = cfg();
  const now = Math.floor(Date.now() / 1000);
  if (!force && token && token.exp - 60 > now) return token.value;
  const res = await fetch(`${c.baseUrl}/v2/auth/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${c.clientId}:${c.clientSecret}`).toString("base64")}` },
    cache: "no-store",
  });
  if (!res.ok) throw new QPayError("QPay нэвтрэлт амжилтгүй ({status}). Client ID/secret-ээ шалгана уу.", { status: res.status });
  const data = (await res.json()) as { access_token: string; expires_in?: number };
  // expires_in нь Unix timestamp; хэрэв жижиг тоо (секундын үлдэгдэл) ирвэл түүнийг ч зөв тооцно
  const exp = data.expires_in ? (data.expires_in > 1e9 ? data.expires_in : now + data.expires_in) : now + 3600;
  token = { value: data.access_token, exp };
  return token.value;
}

/** 401/403 бол токеныг шинэчлээд нэг л удаа дахин оролдоно */
async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const c = cfg();
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(`${c.baseUrl}/v2${path}`, {
      method,
      headers: { Authorization: `Bearer ${await getToken(attempt > 0)}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if ((res.status === 401 || res.status === 403) && attempt === 0) {
      token = null;
      continue;
    }
    const text = await res.text();
    if (!res.ok) {
      console.error("[qpay]", method, path, res.status, text.slice(0, 500));
      throw new QPayError("QPay алдаа ({status})", { status: res.status });
    }
    return (text ? JSON.parse(text) : {}) as T;
  }
  throw new QPayError("QPay нэвтрэлт амжилтгүй");
}

export type BankLink = { name: string; description?: string; logo?: string; link: string };
export type Invoice = { invoiceId: string; qrText: string; qrImage: string; shortUrl?: string; urls: BankLink[] };

export async function createInvoice(opts: { senderInvoiceNo: string; amount: number; description: string; callbackUrl: string }): Promise<Invoice> {
  const c = cfg();
  if (c.mock) {
    const qrText = `MOCK-QPAY:${opts.senderInvoiceNo}:${opts.amount}`;
    return { invoiceId: `mock_${opts.senderInvoiceNo}`, qrText, qrImage: await qrPng(qrText), urls: [] };
  }
  if (!qpayEnabled()) throw new QPayError("QPay тохиргоо хийгдээгүй байна (QPAY_CLIENT_ID, QPAY_CLIENT_SECRET, QPAY_INVOICE_CODE).");
  const r = await call<{ invoice_id: string; qr_text: string; qr_image?: string; qPay_shortUrl?: string; urls?: BankLink[] }>("POST", "/invoice", {
    invoice_code: c.invoiceCode,
    sender_invoice_no: opts.senderInvoiceNo,
    invoice_receiver_code: "terminal",
    invoice_description: opts.description.slice(0, 255),
    amount: opts.amount,
    callback_url: opts.callbackUrl,
  });
  if (!r.invoice_id) throw new QPayError("QPay нэхэмжлэх үүссэнгүй");
  return {
    invoiceId: r.invoice_id,
    qrText: r.qr_text,
    qrImage: r.qr_image ? `data:image/png;base64,${r.qr_image}` : await qrPng(r.qr_text),
    shortUrl: r.qPay_shortUrl,
    urls: r.urls ?? [],
  };
}

export type CheckResult = { paid: boolean; paidAmount: number; paymentId?: string };

export async function checkInvoice(invoiceId: string, amount: number): Promise<CheckResult> {
  if (cfg().mock) return { paid: mockPaid.has(invoiceId), paidAmount: mockPaid.has(invoiceId) ? amount : 0, paymentId: `mockpay_${invoiceId}` };
  const r = await call<{ count?: number; paid_amount?: number; rows?: { payment_id?: string; payment_status?: string; payment_amount?: number | string }[] }>(
    "POST",
    "/payment/check",
    { object_type: "INVOICE", object_id: invoiceId, offset: { page_number: 1, page_limit: 100 } }
  );
  const paidRows = (r.rows ?? []).filter((x) => x.payment_status === "PAID");
  const paidAmount = Number(r.paid_amount ?? paidRows.reduce((a, x) => a + Number(x.payment_amount ?? 0), 0));
  return { paid: paidRows.length > 0 && paidAmount >= amount, paidAmount, paymentId: paidRows[0]?.payment_id };
}

export async function cancelInvoice(invoiceId: string) {
  if (cfg().mock) return;
  try {
    await call("DELETE", `/invoice/${encodeURIComponent(invoiceId)}`);
  } catch (e) {
    console.error("[qpay] cancel failed", e);
  }
}

const qrPng = (text: string) => QRCode.toDataURL(text, { margin: 1, width: 320, errorCorrectionLevel: "M" });

// Локал хөгжүүлэлтэд "төлсөн" болгох (QPAY_MOCK=1 үед л ажиллана)
const mockPaid = ((globalThis as { __qpayMockPaid?: Set<string> }).__qpayMockPaid ??= new Set<string>());
export function mockMarkPaid(invoiceId: string) {
  if (!cfg().mock) throw new QPayError("Mock горим идэвхгүй");
  mockPaid.add(invoiceId);
}
