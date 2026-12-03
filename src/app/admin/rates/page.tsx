import type { Metadata } from "next";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { RatesClient } from "./client";

export const metadata: Metadata = { title: "Rates" };

export default async function RatesPage() {
  const user = await requireUser("rates.manage");
  const orgId = user.org.id;
  const [plans, promos, rooms] = await Promise.all([
    db.ratePlan.findMany({ where: { orgId }, orderBy: { startDate: "asc" } }),
    db.promo.findMany({ where: { orgId }, orderBy: { code: "asc" } }),
    db.room.findMany({ where: { orgId }, select: { type: true, price: true } }),
  ]);
  const types = [...new Map(rooms.map((r) => [r.type, r.price])).entries()].map(([type, price]) => ({ type, price }));
  return (
    <RatesClient
      types={types}
      plans={plans.map((p) => ({ id: p.id, name: p.name, roomType: p.roomType, startDate: p.startDate, endDate: p.endDate, price: p.price, includes: p.includes, active: p.active }))}
      promos={promos.map((p) => ({ id: p.id, code: p.code, percent: p.percent, validTo: p.validTo, active: p.active, uses: p.uses }))}
    />
  );
}
