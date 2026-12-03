import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getT } from "@/i18n/server";
import { PosClient } from "./client";

export default async function PosPage() {
  const user = await requireUser("pos.use");
  const t = await getT();
  const [items, inHouse] = await Promise.all([
    db.posItem.findMany({ where: { orgId: user.org.id, active: true }, orderBy: [{ category: "asc" }, { name: "asc" }] }),
    db.booking.findMany({ where: { orgId: user.org.id, status: "Буудалласан", roomId: { not: null } }, include: { room: true } }),
  ]);
  return (
    <PosClient
      orgName={user.org.name}
      vatRate={user.org.vatRate}
      items={items.map((i) => ({ id: i.id, name: i.name, price: i.price, category: i.category, emoji: i.emoji }))}
      inHouse={inHouse.map((b) => ({ id: b.id, label: t("Өрөө {n} · {guest}", { n: b.room?.number ?? "", guest: b.guest }) }))}
    />
  );
}
