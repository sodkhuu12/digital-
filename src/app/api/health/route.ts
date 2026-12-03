import { pooledDbUrl, directDbUrl } from "@/lib/db-url";
import { db } from "@/lib/server/db";
import { qpayEnabled, qpayMock } from "@/lib/server/qpay";

export const dynamic = "force-dynamic";

/**
 * Байршуулалтын шалгалт: өгөгдлийн сан холбогдсон эсэх, хүснэгтүүд үүссэн эсэх.
 * Нууц утга (холболтын хаяг, нууц үг) хэзээ ч буцаахгүй — зөвхөн хувьсагчийн нэр.
 */
export async function GET() {
  const pooled = pooledDbUrl();
  const direct = directDbUrl();
  const out: Record<string, unknown> = {
    database: { configured: !!pooled, envVar: pooled?.name ?? null, migrationEnvVar: direct?.name ?? null },
    appUrl: !!process.env.APP_URL,
    qpay: qpayMock() ? "mock" : qpayEnabled() ? "configured" : "not-configured",
  };
  let ok = !!pooled;
  if (pooled) {
    try {
      await db.$queryRawUnsafe("SELECT 1");
      (out.database as Record<string, unknown>).connected = true;
      try {
        const [orgs, users] = await Promise.all([db.organization.count(), db.user.count(), db.loginAttempt.count()]);
        (out.database as Record<string, unknown>).migrated = true;
        out.counts = { organizations: orgs, users };
      } catch {
        (out.database as Record<string, unknown>).migrated = false;
        out.hint = "Хүснэгтүүд үүсээгүй — Vercel дээр Redeploy хийнэ үү (build үед prisma migrate deploy ажиллана).";
        ok = false;
      }
    } catch (e) {
      (out.database as Record<string, unknown>).connected = false;
      out.hint = "Өгөгдлийн сантай холбогдож чадсангүй — холболтын хаягаа шалгана уу.";
      console.error("[health]", e);
      ok = false;
    }
  } else {
    out.hint = "Өгөгдлийн сан холбогдоогүй — Vercel → Storage → Neon → Connect, дараа нь Redeploy.";
  }
  return Response.json({ ok, ...out }, { status: ok ? 200 : 503 });
}
