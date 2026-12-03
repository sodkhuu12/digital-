"use client";

import { useState, type FormEvent } from "react";
import { deleteInventoryItem, moveStock, saveInventoryItem } from "@/app/actions/pms";
import { Modal, PageHeader } from "@/components/ui";
import { useT } from "@/components/prefs";
import { useAction } from "@/components/use-action";
import { fmt } from "@/lib/data";

type Item = { id: string; name: string; category: string; unit: string; qty: number; minQty: number; cost: number };
type Move = { id: string; item: string; unit: string; type: string; qty: number; note: string; userName: string; at: string };
const CATS = ["Хүнс", "Ундаа", "Ариун цэвэр", "Цагаан хэрэглэл", "Түлш", "Засвар", "Бусад"];
const typeLabel: Record<string, string> = { in: "Орлого", out: "Зарлага", adjust: "Тооллого" };
const n = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2));

export function InventoryClient({ items, moves, canManage }: { items: Item[]; moves: Move[]; canManage: boolean }) {
  const t = useT();
  const act = useAction();
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<(Item & { isNew: boolean }) | null>(null);
  const [mv, setMv] = useState<{ item: Item; type: "in" | "out" | "adjust"; qty: number; note: string } | null>(null);
  const low = items.filter((i) => i.qty <= i.minQty);
  const value = items.reduce((a, i) => a + i.qty * i.cost, 0);
  const list = items.filter((i) => !q || `${i.name} ${i.category}`.toLowerCase().includes(q.toLowerCase()));

  const saveItem = (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    const { id, isNew, ...d } = edit;
    act.exec(() => saveInventoryItem(isNew ? null : id, d), () => setEdit(null), t("Хадгаллаа"));
  };
  const saveMove = (e: FormEvent) => {
    e.preventDefault();
    if (!mv) return;
    act.exec(() => moveStock(mv.item.id, { type: mv.type, qty: mv.qty, note: mv.note }), () => setMv(null), t("Бүртгэгдлээ"));
  };
  const openMove = (item: Item, type: "in" | "out" | "adjust") => { act.setError(""); setMv({ item, type, qty: type === "adjust" ? item.qty : 1, note: "" }); };

  return (
    <>
      <PageHeader eyebrow={t("Агуулах")} title={t("Бараа материал")} subtitle={t("{n} нэр төрөл · үлдэгдлийн өртөг {v}", { n: items.length, v: fmt(value) })}
        action={canManage && <button className="btn-primary" onClick={() => { act.setError(""); setEdit({ id: "", name: "", category: CATS[0], unit: "ш", qty: 0, minQty: 0, cost: 0, isNew: true }); }}>{t("+ Бараа нэмэх")}</button>} />
      {low.length > 0 && (
        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 animate-fade-up">
          ⚠️ <b>{t("Нөөц багассан")}:</b> {low.map((i) => `${i.name} (${n(i.qty)} ${i.unit})`).join(", ")}
        </div>
      )}
      <div className="card mb-4 p-3"><input className="input max-w-xs" placeholder={t("Бараа хайх…")} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card overflow-x-auto p-0 lg:col-span-2">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="px-5 py-3">{t("Бараа")}</th><th className="px-5 py-3 text-right">{t("Үлдэгдэл")}</th><th className="px-5 py-3 text-right">{t("Өртөг")}</th><th className="px-5 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((i) => (
                <tr key={i.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3"><p className="font-medium">{i.name}</p><p className="text-xs text-slate-500">{t(i.category)} · {t("доод хэмжээ")} {n(i.minQty)} {i.unit}</p></td>
                  <td className={`px-5 py-3 text-right font-semibold tabular-nums ${i.qty <= i.minQty ? "text-rose-600" : ""}`}>{n(i.qty)} {i.unit}</td>
                  <td className="px-5 py-3 text-right tabular-nums text-slate-600">{fmt(i.cost)}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    {canManage && <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => openMove(i, "in")}>+ {t("Орлого")}</button>}
                    <button className="btn-ghost ml-1 px-2.5 py-1.5 text-xs" onClick={() => openMove(i, "out")}>− {t("Зарлага")}</button>
                    {canManage && (
                      <>
                        <button className="btn-ghost ml-1 px-2.5 py-1.5 text-xs" onClick={() => openMove(i, "adjust")}>{t("Тооллого")}</button>
                        <button className="ml-1 rounded-lg px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100" onClick={() => { act.setError(""); setEdit({ ...i, isNew: false }); }}>✎</button>
                        <button className="rounded-lg px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50" onClick={() => confirm(t("Устгах уу?")) && act.exec(() => deleteInventoryItem(i.id), undefined, t("Устгагдлаа"))}>🗑</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={4} className="px-5 py-12 text-center text-slate-500">{t("Бараа алга")}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="card p-0">
          <h2 className="px-5 py-4 font-semibold text-fg">{t("Хөдөлгөөн")}</h2>
          <ul className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
            {moves.map((m) => (
              <li key={m.id} className="px-5 py-2.5">
                <div className="flex justify-between"><span className="font-medium">{m.item}</span><span className={`tabular-nums ${m.type === "in" ? "text-emerald-600" : m.type === "out" ? "text-rose-600" : "text-slate-600"}`}>{m.type === "in" ? "+" : m.type === "out" ? "−" : "±"}{n(Math.abs(m.qty))} {m.unit}</span></div>
                <p className="text-xs text-slate-500">{t(typeLabel[m.type])} · {m.at} · {m.userName}{m.note && ` · ${m.note}`}</p>
              </li>
            ))}
            {moves.length === 0 && <li className="px-5 py-10 text-center text-slate-500">{t("Хөдөлгөөн алга")}</li>}
          </ul>
        </div>
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={t("Бараа")}>
        {edit && (
          <form onSubmit={saveItem} className="space-y-4">
            <div><label className="label">{t("Нэр")} *</label><input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">{t("Ангилал")}</label><select className="input" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>{CATS.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select></div>
              <div><label className="label">{t("Хэмжих нэгж")}</label><input className="input" value={edit.unit} onChange={(e) => setEdit({ ...edit, unit: e.target.value })} placeholder={t("ш, кг, л")} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {edit.isNew && <div><label className="label">{t("Эхний үлдэгдэл")}</label><input type="number" min={0} step="any" className="input" value={edit.qty} onChange={(e) => setEdit({ ...edit, qty: Number(e.target.value) })} /></div>}
              <div><label className="label">{t("Доод хэмжээ")}</label><input type="number" min={0} step="any" className="input" value={edit.minQty} onChange={(e) => setEdit({ ...edit, minQty: Number(e.target.value) })} /></div>
              <div><label className="label">{t("Нэгжийн өртөг (₮)")}</label><input type="number" min={0} className="input" value={edit.cost} onChange={(e) => setEdit({ ...edit, cost: Number(e.target.value) })} /></div>
            </div>
            {act.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{act.error}</p>}
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setEdit(null)}>{t("Болих")}</button><button className="btn-primary" disabled={act.pending}>{t("Хадгалах")}</button></div>
          </form>
        )}
      </Modal>
      <Modal open={!!mv} onClose={() => setMv(null)} title={mv ? `${t(typeLabel[mv.type])} · ${mv.item.name}` : ""}>
        {mv && (
          <form onSubmit={saveMove} className="space-y-4">
            <p className="text-sm text-slate-600">{t("Одоогийн үлдэгдэл")}: <b>{n(mv.item.qty)} {mv.item.unit}</b></p>
            <div><label className="label">{mv.type === "adjust" ? t("Тоолсон үлдэгдэл") : t("Тоо хэмжээ")} ({mv.item.unit})</label><input type="number" min={0} step="any" className="input" value={mv.qty} onChange={(e) => setMv({ ...mv, qty: Number(e.target.value) })} /></div>
            <div><label className="label">{t("Тайлбар")}</label><input className="input" value={mv.note} onChange={(e) => setMv({ ...mv, note: e.target.value })} placeholder={mv.type === "out" ? t("Жишээ: Гал тогоо, өрөө 102") : t("Нийлүүлэгч, баримт")} /></div>
            {act.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{act.error}</p>}
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setMv(null)}>{t("Болих")}</button><button className="btn-primary" disabled={act.pending}>{t("Бүртгэх")}</button></div>
          </form>
        )}
      </Modal>
    </>
  );
}
