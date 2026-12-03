import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { settlePayment } from "@/lib/server/payments";

/**
 * QPay төлбөр хийгдэхэд callback_url-г дуудна.
 * Callback-ийг зөвхөн мэдэгдэл гэж үзэж, /v2/payment/check-ээр баталгаажуулна (settlePayment).
 */
async function handle(req: NextRequest) {
  const pid = req.nextUrl.searchParams.get("pid");
  if (!pid) return new Response("missing pid", { status: 400 });
  try {
    const p = await settlePayment(pid);
    if (!p) return new Response("not found", { status: 404 });
    if (p.status === "PAID") revalidatePath("/admin", "layout");
    return new Response("SUCCESS", { status: 200 });
  } catch (e) {
    console.error("[qpay callback]", e);
    return new Response("error", { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
