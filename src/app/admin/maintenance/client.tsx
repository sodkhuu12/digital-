"use client";

import { useState, type FormEvent } from "react";
import { saveTicket, setTicketStatus } from "@/app/actions/pms";
import { Modal, PageHeader } from "@/components/ui";
import { useT } from "@/components/prefs";
import { useAction } from "@/components/use-action";
import { fmt } from "@/lib/data";

type Ticket = { id: string; roomId: string; room: string; title: string; description: string; priority: string; status: string; assignee: string; cost: number; blocksRoom: boolean; createdAt: string; resolvedAt: string };
const COLS = ["Нээлттэй", "Хийгдэж буй", "Дууссан"] as const;
const PRI = ["Бага", "Энгийн", "Яаралтай"] as const;
const priTone: Record<string, string> = { Бага: "bg-slate-100 text-slate-600", Энгийн: "bg-brand-50 text-brand-700", Яаралтай: "bg-rose-100 text-rose-700" };

export function MaintenanceClient({ tickets, rooms, staff }: { tickets: Ticket[]; rooms: { id: string; label: string }[]; staff: string[] }) {
  const t = useT();
  const act = useAction();
  const [edit, setEdit] = useState<Ticket | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    const { id, roomId, title, description, priority, assignee, cost, blocksRoom } = edit;
    act.exec(() => saveTicket(id || null, { roomId, title, description, priority: priority as (typeof PRI)[number], assignee, cost, blocksRoom }), () => setEdit(null), t("Хадгаллаа"));
  };
  const blank: Ticket = { id: "", roomId: "", room: "", title: "", description: "", priority: "Энгийн", status: "Нээлттэй", assignee: "", cost: 0, blocksRoom: false, createdAt: "", resolvedAt: "" };
  const cost = tickets.filter((k) => k.status === "Дууссан").reduce((a, k) => a + k.cost, 0);

  return (
    <>
      <PageHeader eyebrow={t("Үйл ажиллагаа")} title={t("Засвар үйлчилгээ")}
        subtitle={t("{o} нээлттэй · {u} яаралтай · нийт зардал {c}", { o: tickets.filter((k) => k.status !== "Дууссан").length, u: tickets.filter((k) => k.priority === "Яаралтай" && k.status !== "Дууссан").length, c: fmt(cost) })}
        action={<button className="btn-primary" onClick={() => { act.setError(""); setEdit(blank); }}>{t("+ Эвдрэл бүртгэх")}</button>} />
      <div className="grid gap-4 lg:grid-cols-3">
        {COLS.map((col) => {
          const list = tickets.filter((k) => k.status === col);
          return (
            <div key={col} className="rounded-2xl bg-slate-100/60 p-3">
              <h2 className="mb-3 flex items-center justify-between px-1 text-sm font-semibold text-fg">{t(col)} <span className="rounded-full bg-surface px-2 text-xs text-slate-500">{list.length}</span></h2>
              <div className="space-y-2">
                {list.map((k) => (
                  <div key={k.id} className="card animate-fade-up p-3">
                    <div className="flex items-start justify-between gap-2">
                      <button className="text-left text-sm font-medium text-fg hover:text-brand-600" onClick={() => { act.setError(""); setEdit(k); }}>{k.title}</button>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${priTone[k.priority]}`}>{t(k.priority)}</span>
                    </div>
                    {k.description && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{k.description}</p>}
                    <p className="mt-2 text-xs text-slate-500">
                      {k.room && <>🚪 {k.room}{k.blocksRoom && <span className="text-rose-600"> ({t("хаалттай")})</span>} · </>}
                      {k.assignee && <>👷 {k.assignee} · </>}{k.createdAt.slice(5)}{k.cost > 0 && ` · ${fmt(k.cost)}`}
                    </p>
                    <div className="mt-2 flex gap-1">
                      {COLS.filter((c) => c !== col).map((c) => (
                        <button key={c} disabled={act.pending} onClick={() => act.exec(() => setTicketStatus(k.id, c), undefined, `${k.title}: ${t(c)}`)} className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-200">→ {t(c)}</button>
                      ))}
                    </div>
                  </div>
                ))}
                {list.length === 0 && <p className="py-6 text-center text-xs text-slate-400">{t("Хоосон")}</p>}
              </div>
            </div>
          );
        })}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? t("Засварын бүртгэл") : t("Эвдрэл бүртгэх")}>
        {edit && (
          <form onSubmit={submit} className="space-y-4">
            <div><label className="label">{t("Гарчиг")} *</label><input className="input" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder={t("Жишээ: Халуун ус гарахгүй байна")} required /></div>
            <div><label className="label">{t("Дэлгэрэнгүй")}</label><textarea rows={3} className="input" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">{t("Өрөө / тоног төхөөрөмж")}</label><select className="input" value={edit.roomId} onChange={(e) => setEdit({ ...edit, roomId: e.target.value })}><option value="">{t("— Ерөнхий —")}</option>{rooms.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></div>
              <div><label className="label">{t("Ач холбогдол")}</label><select className="input" value={edit.priority} onChange={(e) => setEdit({ ...edit, priority: e.target.value })}>{PRI.map((p) => <option key={p} value={p}>{t(p)}</option>)}</select></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">{t("Хариуцагч")}</label><input className="input" list="mt-staff" value={edit.assignee} onChange={(e) => setEdit({ ...edit, assignee: e.target.value })} /><datalist id="mt-staff">{staff.map((s) => <option key={s} value={s} />)}</datalist></div>
              <div><label className="label">{t("Зардал (₮)")}</label><input type="number" min={0} className="input" value={edit.cost} onChange={(e) => setEdit({ ...edit, cost: Number(e.target.value) })} /></div>
            </div>
            {edit.roomId && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.blocksRoom} onChange={(e) => setEdit({ ...edit, blocksRoom: e.target.checked })} /> {t("Өрөөг засвар дуустал хаах")}</label>}
            {act.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{act.error}</p>}
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setEdit(null)}>{t("Болих")}</button><button className="btn-primary" disabled={act.pending}>{t("Хадгалах")}</button></div>
          </form>
        )}
      </Modal>
    </>
  );
}
