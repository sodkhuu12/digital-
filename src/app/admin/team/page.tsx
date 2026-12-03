import { can } from "@/lib/permissions";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { TeamClient } from "./client";

export default async function TeamPage() {
  const user = await requireUser("team.view");
  const [members, logs] = await Promise.all([
    db.membership.findMany({ where: { orgId: user.org.id }, include: { user: true }, orderBy: { createdAt: "asc" } }),
    can(user.role, "audit.view") ? db.auditLog.findMany({ where: { orgId: user.org.id }, orderBy: { createdAt: "desc" }, take: 30 }) : Promise.resolve([]),
  ]);
  return (
    <TeamClient
      me={{ id: user.id, role: user.role }}
      canManage={can(user.role, "team.manage")}
      members={members.map((m) => ({ id: m.id, userId: m.userId, name: m.user.name, email: m.user.email, role: m.role as "owner" | "admin" | "member", since: m.createdAt.toISOString().slice(0, 10), title: m.title }))}
      logs={logs.map((l) => ({ id: l.id, user: l.userName, action: l.action, detail: l.detail, at: l.createdAt.toISOString() }))}
    />
  );
}
