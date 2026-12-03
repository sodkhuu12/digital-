import { can, roleLabel } from "@/lib/permissions";
import { requireUser } from "@/lib/server/auth";
import { qpayEnabled, qpayMock } from "@/lib/server/qpay";
import { db } from "@/lib/server/db";
import { siteUrl } from "@/lib/site";
import { SettingsClient } from "./client";

export default async function SettingsPage() {
  const user = await requireUser("dashboard.view");
  const [props, org] = await Promise.all([
    db.room.groupBy({ by: ["property"], where: { orgId: user.org.id }, _count: true, orderBy: { property: "asc" } }),
    db.organization.findUniqueOrThrow({ where: { id: user.org.id } }),
  ]);
  return (
    <SettingsClient
      org={{
        name: user.org.name, slug: user.org.slug, plan: user.org.plan, vatPct: Math.round(user.org.vatRate * 100), currency: org.currency,
        phone: org.phone, email: org.email, address: org.address, checkInTime: org.checkInTime, checkOutTime: org.checkOutTime,
      }}
      properties={props.map((p) => ({ name: p.property, rooms: p._count }))}
      me={{ name: user.name, email: user.email, roleLabel: roleLabel[user.role] }}
      canOrg={can(user.role, "settings.manage")}
      canBilling={can(user.role, "billing.manage")}
      qpay={{
        enabled: qpayEnabled(),
        mock: qpayMock(),
        host: new URL(process.env.QPAY_BASE_URL ?? "https://merchant.qpay.mn").host,
        callback: `${siteUrl()}/api/qpay/callback`,
      }}
    />
  );
}
