import { can } from "@/lib/permissions";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { SalesClient } from "./client";

export default async function SalesPage() {
  const user = await requireUser("sales.view");
  const sales = await db.sale.findMany({ where: { orgId: user.org.id }, orderBy: { createdAt: "desc" }, include: { items: true } });
  const refunded = new Set(sales.filter((s) => s.customer.startsWith("Буцаалт S-")).map((s) => s.customer.replace("Буцаалт ", "")));
  return (
    <SalesClient
      canRefund={can(user.role, "sales.refund")}
      sales={sales.map((s) => ({
        id: s.id, number: s.number, channel: s.channel, method: s.method, customer: s.customer, total: s.total,
        createdAt: s.createdAt.toISOString(), items: s.items.map((i) => `${i.qty}× ${i.name}`).join(", "),
        refunded: refunded.has(`S-${s.number}`), isRefund: s.total < 0,
      }))}
    />
  );
}
