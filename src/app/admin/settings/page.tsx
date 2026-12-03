import { can, roleLabel } from "@/lib/permissions";
import { requireUser } from "@/lib/server/auth";
import { qpayEnabled, qpayMock } from "@/lib/server/qpay";
import { SettingsClient } from "./client";

export default async function SettingsPage() {
  const user = await requireUser("dashboard.view");
  return (
    <SettingsClient
      org={{ name: user.org.name, slug: user.org.slug, plan: user.org.plan, vatPct: Math.round(user.org.vatRate * 100) }}
      me={{ name: user.name, email: user.email, roleLabel: roleLabel[user.role] }}
      canOrg={can(user.role, "settings.manage")}
      canBilling={can(user.role, "billing.manage")}
      qpay={{
        enabled: qpayEnabled(),
        mock: qpayMock(),
        host: new URL(process.env.QPAY_BASE_URL ?? "https://merchant.qpay.mn").host,
        callback: `${(process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "")}/api/qpay/callback`,
      }}
    />
  );
}
