"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup } from "@/app/actions/auth";
import { useT } from "@/components/prefs";
import { Alert } from "@/components/ui";

export default function SignupPage() {
  const [state, action, pending] = useActionState(signup, undefined);
  const f = state?.fields ?? {};
  const t = useT();
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("Байгууллагаа бүртгүүлэх")}</h1>
      <p className="mt-2 text-sm text-slate-500">
        {t("Бүртгэлтэй юу?")} <Link href="/login" className="font-medium text-brand-600 hover:underline">{t("Нэвтрэх")}</Link>
      </p>
      <form action={action} className="mt-8 space-y-4">
        <div>
          <label className="label" htmlFor="orgName">{t("Байгууллагын нэр")}</label>
          <input id="orgName" name="orgName" required className="input" placeholder={t("Жишээ: Хөвсгөл Лодж")} defaultValue={f.orgName} />
        </div>
        <div>
          <label className="label" htmlFor="slug">{t("Онлайн дэлгүүрийн хаяг")}</label>
          <div className="flex items-center rounded-xl border border-slate-200 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
            <span className="pl-3 text-sm text-slate-400">/shop/</span>
            <input id="slug" name="slug" required pattern="[a-z0-9\-]{3,30}" className="w-full rounded-xl px-1 py-2.5 text-sm outline-none" placeholder="khuvsgul-lodge" defaultValue={f.slug} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="name">{t("Таны нэр")}</label>
          <input id="name" name="name" required className="input" defaultValue={f.name} />
        </div>
        <div>
          <label className="label" htmlFor="email">{t("И-мэйл")}</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input" defaultValue={f.email} />
        </div>
        <div>
          <label className="label" htmlFor="password">{t("Нууц үг (8+ тэмдэгт)")}</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
        </div>
        {state?.error && <Alert>{state.error}</Alert>}
        <button className="btn-primary w-full py-3" disabled={pending}>{pending ? t("Үүсгэж байна…") : t("Бүртгүүлэх · 14 хоног үнэгүй")}</button>
        <p className="text-center text-xs text-slate-500">
          {t("Бүртгүүлснээр та")} <Link href="/terms" className="underline hover:text-fg">{t("Үйлчилгээний нөхцөл")}</Link> {t("болон")}{" "}
          <Link href="/privacy" className="underline hover:text-fg">{t("Нууцлалын бодлого")}</Link>{t("-ыг зөвшөөрнө.")}
        </p>
        <p className="text-center text-xs text-slate-500">{t("Та байгууллагын")} <b>{t("Эзэмшигч (owner)")}</b> {t("эрхтэй болно.")}</p>
      </form>
    </>
  );
}
