"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setHousekeeping } from "@/app/actions/pms";
import { Badge, PageHeader, statusTone } from "@/components/ui";
import { useT } from "@/components/prefs";
import { useAction } from "@/components/use-action";

type Room = { id: string; number: string; type: string; property: string; status: string; hkStatus: string; hkAssignee: string; hkNote: string; occupied: boolean; arriving: boolean; departing: boolean };
const HK = ["Цэвэр", "Бохир", "Шалгах"] as const;
const hkStyle: Record<string, string> = {
  Цэвэр: "border-emerald-300 bg-emerald-50/60",
  Бохир: "border-rose-300 bg-rose-50/60",
  Шалгах: "border-amber-300 bg-amber-50/60",
};
const hkDot: Record<string, string> = { Цэвэр: "bg-emerald-500", Бохир: "bg-rose-500", Шалгах: "bg-amber-500" };

export function HousekeepingClient({ rooms, staff }: { rooms: Room[]; staff: string[] }) {
  const t = useT();
  const router = useRouter();
  const act = useAction();
  const [filter, setFilter] = useState<string>("Бүгд");
  const [sel, setSel] = useState<string[]>([]);
  const [assignee, setAssignee] = useState("");
  const apply = (ids: string[], data: Parameters<typeof setHousekeeping>[1], msg: string) =>
    act.exec(() => setHousekeeping(ids, data), () => { setSel([]); router.refresh(); }, msg);
  const list = rooms.filter((r) => filter === "Бүгд" || r.hkStatus === filter || (filter === "Ирэх" && r.arriving));
  const groups = [...new Set(list.map((r) => r.property))];
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <>
      <PageHeader eyebrow="PMS" title={t("Өрөө цэвэрлэгээ")} subtitle={t("{d} бохир · {c} шалгах · {a} өнөөдөр зочин ирэх", { d: rooms.filter((r) => r.hkStatus === "Бохир").length, c: rooms.filter((r) => r.hkStatus === "Шалгах").length, a: rooms.filter((r) => r.arriving).length })} />
      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        {["Бүгд", ...HK, "Ирэх"].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`rounded-lg px-3 py-1.5 text-sm ${filter === s ? "bg-fg text-surface" : "text-slate-600 hover:bg-slate-100"}`}>
            {s === "Ирэх" ? t("Өнөөдөр ирэх") : t(s)}
          </button>
        ))}
        {sel.length > 0 && (
          <div className="ml-auto flex flex-wrap items-center gap-2 animate-scale-in">
            <span className="text-sm text-slate-500">{t("{n} сонгосон", { n: sel.length })}</span>
            <select className="input w-40 py-1.5" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value="">{t("— Ажилтан —")}</option>
              {staff.map((s) => <option key={s}>{s}</option>)}
            </select>
            <button className="btn-ghost px-3 py-1.5 text-xs" disabled={act.pending} onClick={() => apply(sel, { hkAssignee: assignee }, t("Хуваарилагдлаа"))}>{t("Хуваарилах")}</button>
            <button className="btn-primary px-3 py-1.5 text-xs" disabled={act.pending} onClick={() => apply(sel, { hkStatus: "Цэвэр" }, t("Цэвэр боллоо"))}>✓ {t("Цэвэр")}</button>
          </div>
        )}
      </div>

      {groups.map((g) => (
        <section key={g} className="mb-6">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">{g}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {list.filter((r) => r.property === g).map((r) => (
              <div key={r.id} className={`relative rounded-2xl border-2 p-3 transition animate-fade-up ${hkStyle[r.hkStatus] ?? ""} ${sel.includes(r.id) ? "ring-2 ring-brand-500" : ""}`}>
                <label className="absolute right-3 top-3"><input type="checkbox" checked={sel.includes(r.id)} onChange={() => toggle(r.id)} aria-label={r.number} /></label>
                <p className="text-lg font-semibold text-fg">{r.number}</p>
                <p className="text-xs text-slate-500">{t(r.type)}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  <Badge tone={statusTone[r.status]}>{t(r.status)}</Badge>
                  {r.arriving && <span className="rounded-full bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">{t("Ирэх")}</span>}
                  {r.departing && <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">{t("Гарах")}</span>}
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-fg"><span className={`size-2 rounded-full ${hkDot[r.hkStatus]}`} />{t(r.hkStatus)}{r.hkAssignee && <span className="truncate text-slate-500">· {r.hkAssignee}</span>}</p>
                {r.hkNote && <p className="mt-1 truncate text-[11px] text-slate-500" title={r.hkNote}>📝 {r.hkNote}</p>}
                <div className="mt-3 grid grid-cols-3 gap-1">
                  {HK.map((s) => (
                    <button key={s} disabled={act.pending || r.hkStatus === s} onClick={() => apply([r.id], { hkStatus: s }, `${r.number}: ${t(s)}`)}
                      className={`rounded-lg py-1 text-[11px] font-medium transition ${r.hkStatus === s ? "bg-fg text-surface" : "bg-surface/80 text-slate-600 hover:bg-surface"}`}>
                      {t(s)}
                    </button>
                  ))}
                </div>
                <button className="mt-1.5 w-full text-[11px] text-slate-500 hover:text-fg" onClick={() => { const n = prompt(t("Тэмдэглэл"), r.hkNote); if (n !== null) apply([r.id], { hkNote: n }, t("Хадгаллаа")); }}>{t("Тэмдэглэл")}</button>
              </div>
            ))}
          </div>
        </section>
      ))}
      {list.length === 0 && <p className="card p-10 text-center text-sm text-slate-500">{t("Тохирох өрөө алга")}</p>}
    </>
  );
}
