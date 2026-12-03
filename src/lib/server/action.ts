import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Permission } from "@/lib/permissions";
import { authorize, ForbiddenError, type CurrentUser } from "./auth";
import { getT } from "@/i18n/server";
import type { Vars } from "@/i18n/translate";

export type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

/** message нь монгол эх түлхүүр; run() орчуулна. Хувьсагчийг vars-аар дамжуулна. */
export class UserError extends Error {
  constructor(message: string, readonly vars?: Vars) {
    super(message);
  }
}

/** Эрх шалгаад үйлдэл гүйцэтгэнэ, алдааг хэрэглэгчид ойлгомжтой буцаана */
export async function run<T>(perm: Permission, fn: (u: CurrentUser) => Promise<T>): Promise<Result<T>> {
  try {
    const user = await authorize(perm);
    const data = await fn(user);
    revalidatePath("/admin", "layout");
    return { ok: true, data };
  } catch (e) {
    const t = await getT();
    if (e instanceof UserError) return { ok: false, error: t(e.message, e.vars) };
    if (e instanceof ForbiddenError) return { ok: false, error: t(e.message) };
    if (e instanceof z.ZodError) return { ok: false, error: t(e.issues[0].message) };
    console.error(e);
    return { ok: false, error: t("Серверийн алдаа гарлаа. Дахин оролдоно уу.") };
  }
}
