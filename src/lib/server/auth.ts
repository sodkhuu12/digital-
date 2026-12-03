import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { can, type Permission, type Role } from "@/lib/permissions";
import { db } from "./db";
import { pooledDbUrl } from "@/lib/db-url";

export const SESSION_COOKIE = "nc_session";
const SESSION_DAYS = 30;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function createSession(userId: string, orgId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  // DB-д зөвхөн хэшийг хадгална — DB алдагдсан ч токен ашиглах боломжгүй
  await db.session.create({ data: { id: sha256(token), userId, orgId, expiresAt } });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: sha256(token) } });
  store.delete(SESSION_COOKIE);
}

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  org: { id: string; name: string; slug: string; plan: string; vatRate: number };
  sessionId: string;
};

/** Нэг request дотор нэг л удаа DB-ээс уншина */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  // Өгөгдлийн сан холбогдоогүй үед хуудас унахгүй — нэвтрээгүй гэж үзнэ (нэвтрэх маягт алдааг харуулна)
  if (!pooledDbUrl()) return null;
  const session = await db.session.findUnique({ where: { id: sha256(token) }, include: { user: true } });
  if (!session || session.expiresAt < new Date()) return null;
  const membership = await db.membership.findUnique({
    where: { userId_orgId: { userId: session.userId, orgId: session.orgId } },
    include: { org: true },
  });
  if (!membership) return null; // багаас хасагдсан бол session хүчингүй
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: membership.role as Role,
    org: {
      id: membership.org.id,
      name: membership.org.name,
      slug: membership.org.slug,
      plan: membership.org.plan,
      vatRate: membership.org.vatRate,
    },
    sessionId: session.id,
  };
});

/** Хуудсанд: нэвтрээгүй бол /login, эрхгүй бол /admin руу */
export async function requireUser(permission?: Permission) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (permission && !can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}

export class ForbiddenError extends Error {}

/** Server action-д: эрхгүй бол алдаа шиднэ */
export async function authorize(permission: Permission) {
  const user = await getCurrentUser();
  if (!user) throw new ForbiddenError("Нэвтрэх шаардлагатай");
  if (!can(user.role, permission)) throw new ForbiddenError("Танд энэ үйлдлийг хийх эрх байхгүй");
  return user;
}

export async function audit(user: { id: string; name: string } | null, orgId: string, action: string, detail: string) {
  await db.auditLog.create({
    data: { orgId, userId: user?.id, userName: user?.name ?? "Систем", action, detail },
  });
}
