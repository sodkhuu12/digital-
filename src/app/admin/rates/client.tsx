"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { deletePromo, deleteRatePlan, savePromo, saveRatePlan } from "@/app/actions/pms";
import { Badge, Modal, PageHeader } from "@/components/ui";
import { useT } from "@/components/prefs";
import { useAction } from "@/components/use-action";
import { fmt } from "@/lib/data";

type Plan = { id: string; name: string; roomType: string; startDate: string; endDate: string; price: number; includes: string; active: boolean };
type Promo = { id: string; code: string; percent: number; validTo: string; active: boolean; uses: number };

export function RatesClient({ plans, promos, types }: { plans: Plan[]; promos: Promo[]; types: { type: string; price: number }[] }) {
  const t = useT();
  const act = useAction();
  const today = new Date().toISOString().slice(0, 10);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [promo, setPromo] = useState<Promo | null>(null);
  const savePlan = (e: FormEvent) => { e.preventDefault(); if (!plan) return; const { id, ...d } = plan; act.exec(() => saveRatePlan(id || null, d), () => setPlan(null), t("Хадгаллаа")); };
  const savePr = (e: FormEvent) => { e.preventDefault(); if (!promo) return; const { id, ...d } = promo; act.exec(() => savePromo(id || null, d), () => setPromo(null), t("Хадгаллаа")); };
  const open = (fn: () => void) => { act.setError(""); fn(); };

  return (
    <>
      <PageHeader eyebrow={t("Орлогын удирдлага")} title={t("Үнэ, багц, хөнгөлөлт")} subtitle={t("Улирлын үнэ захиалгын дүнд автоматаар тооцогдоно")} />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {types.map((x) => {
          const cur = plans.find((p) => p.active && (p.roomType === x.type || p.roomType === "*") && p.startDate <= today && today <= p.endDate);
          return (
            <div key={x.type} className="card animate-fade-up p-4">
              <p className="text-xs text-slate-500">{t(x.type)}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-fg">{fmt(cur?.price ?? x.price)}</p>
              <p className="text-xs text-slate-500">{cur ? `${t("Өнөөдөр")}: ${cur.name}` : t("Үндсэн үнэ")}</p>
            </div>
          );
        })}
      </div>

      <div className="card mb-6 animate-fade-up overflow-x-auto p-0">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="font-semibold text-fg">{t("Улирлын үнэ, багц")}</h2>
          <button className="btn-primary" onClick={() => open(() => setPlan({ id: "", name: "", roomType: "*", startDate: today, endDate: today, price: types[0]?.price ?? 100000, includes: "", active: true }))}>{t("+ Үнэ нэмэх")}</button>
        </div>
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-y border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-5 py-2.5">{t("Нэр")}</th><th className="px-5 py-2.5">{t("Өрөөний төрөл")}</th><th className="px-5 py-2.5">{t("Хугацаа")}</th><th className="px-5 py-2.5 text-right">{t("Шөнийн үнэ")}</th><th className="px-5 py-2.5">{t("Багцад орсон")}</th><th className="px-5 py-2.5" /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {plans.map((p) => (
              <tr key={p.id} className={p.active ? "" : "opacity-50"}>
                <td className="px-5 py-3 font-medium">{p.name} {p.startDate <= today && today <= p.endDate && p.active && <Badge tone="green">{t("Идэвхтэй")}</Badge>}</td>
                <td className="px-5 py-3">{p.roomType === "*" ? t("Бүх төрөл") : t(p.roomType)}</td>
                <td className="px-5 py-3 text-xs">{p.startDate} → {p.endDate}</td>
                <td className="px-5 py-3 text-right font-semibold tabular-nums">{fmt(p.price)}</td>
                <td className="max-w-[200px] truncate px-5 py-3 text-xs text-slate-600">{p.includes || "—"}</td>
                <td className="whitespace-nowrap px-5 py-3 text-right">
                  <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => open(() => setPlan(p))}>{t("Засах")}</button>
                  <button className="ml-1 rounded-lg px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50" onClick={() => confirm(t("Устгах уу?")) && act.exec(() => deleteRatePlan(p.id), undefined, t("Устгагдлаа"))}>🗑</button>
                </td>
              </tr>
            ))}
            {plans.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">{t("Улирлын үнэ алга — өрөөний үндсэн үнэ хэрэглэгдэнэ")}</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card animate-fade-up overflow-x-auto p-0">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="font-semibold text-fg">{t("Урамшууллын код")}</h2>
            <button className="btn-ghost" onClick={() => open(() => setPromo({ id: "", code: "", percent: 10, validTo: "", active: true, uses: 0 }))}>{t("+ Код нэмэх")}</button>
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100 border-t border-slate-100">
              {promos.map((p) => (
                <tr key={p.id} className={p.active && (!p.validTo || p.validTo >= today) ? "" : "opacity-50"}>
                  <td className="px-5 py-3 font-mono font-semibold">{p.code}</td>
                  <td className="px-5 py-3 text-emerald-600">−{p.percent}%</td>
                  <td className="px-5 py-3 text-xs">{p.validTo ? `${t("Дуусах")}: ${p.validTo}` : t("Хугацаагүй")}</td>
                  <td className="px-5 py-3 text-xs text-slate-500">{t("{n} удаа", { n: p.uses })}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => open(() => setPromo(p))}>{t("Засах")}</button>
                    <button className="ml-1 rounded-lg px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50" onClick={() => confirm(t("Устгах уу?")) && act.exec(() => deletePromo(p.id), undefined, t("Устгагдлаа"))}>🗑</button>
                  </td>
                </tr>
              ))}
              {promos.length === 0 && <tr><td className="px-5 py-10 text-center text-slate-500">{t("Код алга")}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="card animate-fade-up p-5">
          <h2 className="font-semibold text-fg">{t("Аяллын багц")}</h2>
          <p className="mt-2 text-sm text-slate-600">{t("Аялал, багц үйлчилгээг “Аялал, бараа” хэсэгт үүсгэж онлайн дэлгүүрт борлуулна. Өрөөний багц (жишээ нь өглөөний цайтай) бол дээрх улирлын үнэд “Багцад орсон” үйлчилгээг бичнэ.")}</p>
          <Link href="/admin/catalog" className="btn-ghost mt-4">{t("Аялал, бараа")} →</Link>
        </div>
      </div>

      <Modal open={!!plan} onClose={() => setPlan(null)} title={t("Улирлын үнэ")}>
        {plan && (
          <form onSubmit={savePlan} className="space-y-4">
            <div><label className="label">{t("Нэр")} *</label><input className="input" value={plan.name} onChange={(e) => setPlan({ ...plan, name: e.target.value })} placeholder={t("Жишээ: Зуны оргил улирал")} required /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">{t("Өрөөний төрөл")}</label>
                <select className="input" value={plan.roomType} onChange={(e) => setPlan({ ...plan, roomType: e.target.value })}>
                  <option value="*">{t("Бүх төрөл")}</option>
                  {types.map((x) => <option key={x.type} value={x.type}>{t(x.type)} ({fmt(x.price)})</option>)}
                </select>
              </div>
              <div><label className="label">{t("Шөнийн үнэ (₮)")}</label><input type="number" min={1} className="input" value={plan.price} onChange={(e) => setPlan({ ...plan, price: Number(e.target.value) })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">{t("Эхлэх")}</label><input type="date" className="input" value={plan.startDate} onChange={(e) => setPlan({ ...plan, startDate: e.target.value })} /></div>
              <div><label className="label">{t("Дуусах")}</label><input type="date" className="input" value={plan.endDate} onChange={(e) => setPlan({ ...plan, endDate: e.target.value })} /></div>
            </div>
            <div><label className="label">{t("Багцад орсон")}</label><input className="input" value={plan.includes} onChange={(e) => setPlan({ ...plan, includes: e.target.value })} placeholder={t("Өглөөний цай, трансфер…")} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={plan.active} onChange={(e) => setPlan({ ...plan, active: e.target.checked })} /> {t("Идэвхтэй")}</label>
            {act.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{act.error}</p>}
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setPlan(null)}>{t("Болих")}</button><button className="btn-primary" disabled={act.pending}>{t("Хадгалах")}</button></div>
          </form>
        )}
      </Modal>
      <Modal open={!!promo} onClose={() => setPromo(null)} title={t("Урамшууллын код")}>
        {promo && (
          <form onSubmit={savePr} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">{t("Код")} *</label><input className="input font-mono uppercase" value={promo.code} onChange={(e) => setPromo({ ...promo, code: e.target.value.toUpperCase() })} placeholder="SUMMER10" required /></div>
              <div><label className="label">{t("Хөнгөлөлт (%)")}</label><input type="number" min={1} max={100} className="input" value={promo.percent} onChange={(e) => setPromo({ ...promo, percent: Number(e.target.value) })} /></div>
            </div>
            <div><label className="label">{t("Дуусах огноо")}</label><input type="date" className="input" value={promo.validTo} onChange={(e) => setPromo({ ...promo, validTo: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={promo.active} onChange={(e) => setPromo({ ...promo, active: e.target.checked })} /> {t("Идэвхтэй")}</label>
            {act.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{act.error}</p>}
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setPromo(null)}>{t("Болих")}</button><button className="btn-primary" disabled={act.pending}>{t("Хадгалах")}</button></div>
          </form>
        )}
      </Modal>
    </>
  );
}
