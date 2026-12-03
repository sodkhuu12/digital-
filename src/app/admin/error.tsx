"use client";

import { useT } from "@/components/prefs";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  return (
    <div className="card mx-auto mt-16 max-w-md animate-scale-in p-8 text-center">
      <p className="text-4xl">⚠️</p>
      <h1 className="mt-4 text-lg font-semibold">{t("Алдаа гарлаа")}</h1>
      <p className="mt-1 text-sm text-slate-500">{t("Хуудсыг ачаалах үед асуудал гарлаа. Дахин оролдоно уу.")}</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-slate-400">#{error.digest}</p>}
      <button onClick={reset} className="btn-primary mt-6">{t("Дахин оролдох")}</button>
    </div>
  );
}
