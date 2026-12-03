"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { audit, createSession, destroySession, getCurrentUser, hashPassword, verifyPassword } from "@/lib/server/auth";
import { db, DbNotConfiguredError } from "@/lib/server/db";
import { getT } from "@/i18n/server";
import { clearAttempts, clientIp, isLimited, recordAttempt } from "@/lib/server/rate-limit";

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | undefined;


const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("И-мэйл буруу байна"),
  password: z.string().min(1, "Нууц үгээ оруулна уу"),
});

/** Өгөгдлийн сангийн алдааг хэрэглэгчид ойлгомжтой болгоно (дотоод мэдээлэл задруулахгүй) */
function dbError(e: unknown, t: (k: string) => string) {
  console.error("[auth]", e);
  if (e instanceof DbNotConfiguredError) return t("Өгөгдлийн сан холбогдоогүй байна. Админ Vercel дээр Neon өгөгдлийн сан холбох шаардлагатай.");
  const msg = e instanceof Error ? e.message : "";
  if (/does not exist|relation|P2021/i.test(msg)) return t("Өгөгдлийн сангийн хүснэгтүүд үүсээгүй байна. Vercel дээр Redeploy хийнэ үү.");
  return t("Өгөгдлийн сантай холбогдож чадсангүй. Түр хүлээгээд дахин оролдоно уу.");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const t = await getT();
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: t(parsed.error.issues[0].message), fields: { email: String(form.get("email") ?? "") } };
  const { email, password } = parsed.data;

  let target = "/admin";
  try {
    // Brute-force хамгаалалт: нэг и-мэйлд 15 минутад 5, нэг IP-д 30 буруу оролдлого
    const ipKey = `ip:${await clientIp()}`;
    if ((await isLimited([email], 5, 15)) || (await isLimited([ipKey], 30, 15)))
      return { error: t("Олон удаа буруу оролдлоо. 15 минутын дараа дахин оролдоно уу."), fields: { email } };

    const user = await db.user.findUnique({ where: { email }, include: { memberships: { orderBy: { createdAt: "asc" } } } });
    const ok = user
      ? await verifyPassword(password, user.passwordHash)
      : await verifyPassword(password, "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali");
    if (!user || !ok) {
      await recordAttempt([email, ipKey]);
      return { error: t("И-мэйл эсвэл нууц үг буруу байна"), fields: { email } };
    }
    await clearAttempts(email);
    const membership = user.memberships[0];
    if (!membership) return { error: t("Таны бүртгэл ямар ч байгууллагад хамааралгүй байна"), fields: { email } };

    await createSession(user.id, membership.orgId);
    const next = String(form.get("next") ?? "");
    await audit(user, membership.orgId, "auth.login", user.email);
    target = next.startsWith("/admin") ? next : "/admin";
  } catch (e) {
    return { error: dbError(e, t), fields: { email } };
  }
  redirect(target);
}

const signupSchema = z.object({
  name: z.string().trim().min(2, "Нэрээ оруулна уу"),
  email: z.string().trim().toLowerCase().email("И-мэйл буруу байна"),
  password: z.string().min(8, "Нууц үг хамгийн багадаа 8 тэмдэгт"),
  orgName: z.string().trim().min(2, "Байгууллагын нэр оруулна уу"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,30}$/, "Хаяг нь 3-30 латин жижиг үсэг, тоо, зураас байна"),
});

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const t = await getT();
  const raw = Object.fromEntries(form) as Record<string, string>;
  const parsed = signupSchema.safeParse(raw);
  const fields = { name: raw.name, email: raw.email, orgName: raw.orgName, slug: raw.slug };
  if (!parsed.success) return { error: t(parsed.error.issues[0].message), fields };
  const d = parsed.data;

  try {
    // Спам бүртгэлээс хамгаалах: нэг IP-ээс цагт 5 байгууллага
    const signupKey = `signup:${await clientIp()}`;
    if (await isLimited([signupKey], 5, 60)) return { error: t("Хэт олон бүртгэл үүсгэлээ. Түр хүлээгээд дахин оролдоно уу."), fields };
    await recordAttempt([signupKey]);
    if (await db.user.findUnique({ where: { email: d.email } })) return { error: t("Энэ и-мэйлээр бүртгэл үүссэн байна"), fields };
    if (await db.organization.findUnique({ where: { slug: d.slug } })) return { error: t("Энэ дэлгүүрийн хаяг аль хэдийн авсан байна"), fields };

    const passwordHash = await hashPassword(d.password);
    const { user, org } = await db.$transaction(async (tx) => {
      const org = await tx.organization.create({ data: { name: d.orgName, slug: d.slug } });
      const user = await tx.user.create({
        data: { email: d.email, name: d.name, passwordHash, memberships: { create: { orgId: org.id, role: "owner" } } },
      });
      return { user, org };
    });

    await createSession(user.id, org.id);
    await audit(user, org.id, "org.create", `${org.name} байгууллага үүсгэв`);
  } catch (e) {
    return { error: dbError(e, t), fields };
  }
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

/** Олон байгууллагад харьяалагддаг хэрэглэгч байгууллага солих */
export async function switchOrg(orgId: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const m = await db.membership.findUnique({ where: { userId_orgId: { userId: user.id, orgId } } });
  if (!m) return;
  await db.session.update({ where: { id: user.sessionId }, data: { orgId } });
  redirect("/admin");
}
