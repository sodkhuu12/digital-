"use client";

import { useState, type FormEvent } from "react";
import { deleteExpense, saveExpense } from "@/app/actions/pms";
import { useT } from "@/components/prefs";
import { useAction } from "@/components/use-action";
import { fmt } from "@/lib/data";

const CATS = ["Цалин", "Хүнс", "Ашиглалт", "Засвар", "Маркетинг", "Түрээс", "Татвар", "Бусад"] as const;
type Expense = { id: string; date: string; category: string; description: string; amount: number; userName: string };

export function ExpensesPanel({ expenses, canEdit, today }: { expenses: Expense[]; canEdit: boolean; today: string }) {
  const t = useT();
  const act = useAction();
  const [f, setF] = useState({ date: today, category: CATS[0] as (typeof CATS)[number], description: "", amount: 0 });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    act.exec(() => saveExpense(f), () => setF({ ...f, description: "", amount: 0 }), t("Зардал бүртгэгдлээ"));
  };
  return (
    <div className="card animate-fade-up p-6">
      <h2 className="mb-4 font-semibold text-fg">{t("Зардал")}</h2>
      {canEdit && (
        <form onSubmit={submit} className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          <input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as (typeof CATS)[number] })}>{CATS.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select>
          <input className="input sm:col-span-2" placeholder={t("Тайлбар")} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} required />
          <div className="col-span-2 flex gap-2 sm:col-span-1">
            <input type="number" min={1} className="input" placeholder="₮" value={f.amount || ""} onChange={(e) => setF({ ...f, amount: Number(e.target.value) })} required />
            <button className="btn-primary px-3" disabled={act.pending}>+</button>
          </div>
        </form>
      )}
      {act.error && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{act.error}</p>}
      <ul className="divide-y divide-slate-100 text-sm">
        {expenses.map((e) => (
          <li key={e.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0"><p className="truncate font-medium">{e.description}</p><p className="text-xs text-slate-500">{e.date} · {t(e.category)} · {e.userName}</p></div>
            <span className="flex items-center gap-2 tabular-nums">{fmt(e.amount)}
              {canEdit && <button className="rounded px-1.5 text-xs text-rose-600 hover:bg-rose-50" onClick={() => confirm(t("Устгах уу?")) && act.exec(() => deleteExpense(e.id), undefined, t("Устгагдлаа"))}>🗑</button>}
            </span>
          </li>
        ))}
        {expenses.length === 0 && <li className="py-8 text-center text-slate-500">{t("Энэ сард зардал алга")}</li>}
      </ul>
    </div>
  );
}
