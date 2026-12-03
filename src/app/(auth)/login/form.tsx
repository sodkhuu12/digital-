"use client";

import { useActionState, useState } from "react";
import { login } from "@/app/actions/auth";
import { useT } from "@/components/prefs";
import { Alert } from "@/components/ui";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  const [show, setShow] = useState(false);
  const t = useT();
  return (
    <form action={action} className="mt-8 space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="email">{t("И-мэйл")}</label>
        <input id="email" name="email" type="email" autoComplete="email" required autoFocus className="input py-3" defaultValue={state?.fields?.email} />
      </div>
      <div>
        <label className="label" htmlFor="password">{t("Нууц үг")}</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required className="input py-3 pr-16" />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100">{show ? t("Нуух") : t("Харах")}</button>
        </div>
      </div>
      {state?.error && <Alert>{state.error}</Alert>}
      <button className="btn-primary w-full py-3" disabled={pending}>
        {pending ? <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : null}
        {pending ? t("Шалгаж байна…") : t("Нэвтрэх")}
      </button>
    </form>
  );
}
