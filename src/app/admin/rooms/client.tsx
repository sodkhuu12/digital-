"use client";

import { useState, type FormEvent } from "react";
import { deleteRoom, saveRoom, setRoomStatus } from "@/app/actions/ops";
import { Badge, Modal, PageHeader, statusTone } from "@/components/ui";
import { useT } from "@/components/prefs";
import { useAction } from "@/components/use-action";
import { fmt } from "@/lib/data";

type Room = { id: string; number: string; type: string; property: string; price: number; capacity: number; status: string; guest: string };
const statuses = ["Сул", "Захиалгатай", "Цэвэрлэгээ", "Засвар"];
const types = ["Стандарт", "Делюкс", "Сюит", "Гэр", "Майхан"];
const border: Record<string, string> = { Сул: "border-l-emerald-500", Захиалгатай: "border-l-brand-500", Цэвэрлэгээ: "border-l-amber-500", Засвар: "border-l-rose-500" };

export function RoomsClient({ rooms, canEdit }: { rooms: Room[]; canEdit: boolean }) {
  const t = useT();
  const properties = [...new Set(rooms.map((r) => r.property))];
  const status = useAction();
  const save = useAction();
  const [edit, setEdit] = useState<{ id: string | null; number: string; type: string; property: string; price: number; capacity: number } | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    const { id, ...data } = edit;
    save.exec(() => saveRoom(id, data), () => setEdit(null), t("Өрөө хадгалагдлаа"));
  };

  return (
    <>
      <PageHeader
        title={t("Өрөө / Гэр")}
        subtitle={t("Өрөөний төлөв, цэвэрлэгээ (housekeeping)")}
        action={canEdit && (
          <button className="btn-primary" onClick={() => { save.setError(""); setEdit({ id: null, number: "", type: "Стандарт", property: properties[0] ?? "", price: 150000, capacity: 2 }); }}>
            {t("+ Өрөө нэмэх")}
          </button>
        )}
      />
      {status.error && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{status.error}</p>}
      {rooms.length === 0 && <p className="card p-10 text-center text-slate-500">{t("Өрөө бүртгэгдээгүй байна.")}</p>}
      {properties.map((p) => (
        <section key={p} className="mb-8">
          <h2 className="mb-3 font-semibold text-slate-700">{p}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
            {rooms.filter((r) => r.property === p).map((r) => (
              <div key={r.id} className={`card border-l-4 p-4 ${border[r.status]}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xl font-bold">{r.number}</p>
                    <p className="text-xs text-slate-500">{t(r.type)} · {t("{n} хүн", { n: r.capacity })}</p>
                  </div>
                  <Badge tone={statusTone[r.status]}>{t(r.status)}</Badge>
                </div>
                <p className="mt-3 text-sm font-medium tabular-nums">{fmt(r.price)} <span className="text-xs font-normal text-slate-500">{t("/шөнө")}</span></p>
                <p className="mt-1 h-4 truncate text-xs text-slate-500">{r.guest && `👤 ${r.guest}`}</p>
                <select className="input mt-3 py-1.5 text-xs" value={r.status} disabled={status.pending} onChange={(e) => status.exec(() => setRoomStatus(r.id, e.target.value), undefined, `${r.number}: ${t(e.target.value)}`)} aria-label={t("{n} төлөв", { n: r.number })}>
                  {statuses.map((s) => <option key={s} value={s}>{t(s)}</option>)}
                </select>
                {canEdit && (
                  <div className="mt-2 flex gap-1 text-xs">
                    <button onClick={() => { save.setError(""); setEdit({ id: r.id, number: r.number, type: r.type, property: r.property, price: r.price, capacity: r.capacity }); }} className="rounded-lg px-2 py-1 text-slate-600 hover:bg-slate-100">✎ {t("Засах")}</button>
                    <button onClick={() => confirm(t("{n} өрөөг устгах уу?", { n: r.number })) && status.exec(() => deleteRoom(r.id), undefined, t("Өрөө устгагдлаа"))} className="rounded-lg px-2 py-1 text-rose-600 hover:bg-rose-50">{t("Устгах")}</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? t("Өрөө засах") : t("Өрөө нэмэх")}>
        {edit && (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">{t("Дугаар")} *</label><input className="input" value={edit.number} onChange={(e) => setEdit({ ...edit, number: e.target.value })} required /></div>
              <div>
                <label className="label">{t("Төрөл")}</label>
                <select className="input" value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value })}>{types.map((ty) => <option key={ty} value={ty}>{t(ty)}</option>)}</select>
              </div>
            </div>
            <div>
              <label className="label">{t("Байршил / Салбар")} *</label>
              <input className="input" list="props" value={edit.property} onChange={(e) => setEdit({ ...edit, property: e.target.value })} required />
              <datalist id="props">{properties.map((p) => <option key={p} value={p} />)}</datalist>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">{t("Үнэ / шөнө (₮)")}</label><input type="number" min={1} step={1000} className="input" value={edit.price} onChange={(e) => setEdit({ ...edit, price: Number(e.target.value) })} /></div>
              <div><label className="label">{t("Багтаамж")}</label><input type="number" min={1} className="input" value={edit.capacity} onChange={(e) => setEdit({ ...edit, capacity: Number(e.target.value) })} /></div>
            </div>
            {save.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{save.error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEdit(null)} className="btn-ghost">{t("Болих")}</button>
              <button className="btn-primary" disabled={save.pending}>{t("Хадгалах")}</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
