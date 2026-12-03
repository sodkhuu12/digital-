import type { Metadata } from "next";
import { fmtDateTime } from "@/lib/data";
import { can } from "@/lib/permissions";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { InventoryClient } from "./client";

export const metadata: Metadata = { title: "Inventory" };

export default async function InventoryPage() {
  const user = await requireUser("inventory.use");
  const orgId = user.org.id;
  const [items, moves] = await Promise.all([
    db.inventoryItem.findMany({ where: { orgId }, orderBy: [{ category: "asc" }, { name: "asc" }] }),
    db.stockMove.findMany({ where: { orgId }, include: { item: { select: { name: true, unit: true } } }, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);
  return (
    <InventoryClient
      canManage={can(user.role, "inventory.manage")}
      items={items.map((i) => ({ id: i.id, name: i.name, category: i.category, unit: i.unit, qty: i.qty, minQty: i.minQty, cost: i.cost }))}
      moves={moves.map((m) => ({ id: m.id, item: m.item.name, unit: m.item.unit, type: m.type, qty: m.qty, note: m.note, userName: m.userName, at: fmtDateTime(m.createdAt.toISOString()) }))}
    />
  );
}
