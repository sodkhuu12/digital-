import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/server/db";
import { sweepExpired } from "@/lib/server/payments";

// Vercel Cron (vercel.json) өдөр бүр дуудна: хугацаа дууссан төлбөр, сесс, нэвтрэх оролдлогыг цэвэрлэнэ.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const now = new Date();
  const orgs = await db.payment.findMany({ where: { status: "PENDING", expiresAt: { lt: now } }, distinct: ["orgId"], select: { orgId: true } });
  for (const o of orgs) await sweepExpired(o.orgId);
  const [sessions, attempts] = await Promise.all([
    db.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - 86_400_000) } } }),
  ]);
  return NextResponse.json({ ok: true, paymentOrgs: orgs.length, sessions: sessions.count, attempts: attempts.count });
}
