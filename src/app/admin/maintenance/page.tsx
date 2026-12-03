import type { Metadata } from "next";
import { fmtDateTime } from "@/lib/data";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { MaintenanceClient } from "./client";

export const metadata: Metadata = { title: "Maintenance" };

export default async function MaintenancePage() {
  const user = await requireUser("maintenance.manage");
  const orgId = user.org.id;
  const [tickets, rooms, members] = await Promise.all([
    db.maintenanceTicket.findMany({ where: { orgId }, include: { room: { select: { number: true } } }, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 300 }),
    db.room.findMany({ where: { orgId }, orderBy: { number: "asc" }, select: { id: true, number: true, property: true } }),
    db.membership.findMany({ where: { orgId }, include: { user: { select: { name: true } } } }),
  ]);
  return (
    <MaintenanceClient
      staff={members.map((m) => m.user.name)}
      rooms={rooms.map((r) => ({ id: r.id, label: `${r.number} · ${r.property}` }))}
      tickets={tickets.map((k) => ({
        id: k.id, roomId: k.roomId ?? "", room: k.room?.number ?? "", title: k.title, description: k.description, priority: k.priority, status: k.status,
        assignee: k.assignee, cost: k.cost, blocksRoom: k.blocksRoom, createdAt: fmtDateTime(k.createdAt.toISOString()), resolvedAt: k.resolvedAt ? fmtDateTime(k.resolvedAt.toISOString()) : "",
      }))}
    />
  );
}
