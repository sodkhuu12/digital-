"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { saveGuest } from "@/app/actions/pms";
import { Modal, PageHeader } from "@/components/ui";
import { useT } from "@/components/prefs";
import { useAction } from "@/components/use-action";
import { fmt } from "@/lib/data";

export type GuestRow = {
  id: string; name: string; phone: string; email: string; country: string; document: string; preferences: string; notes: string; vip: boolean;
  stays: number; spent: number; last: string;
};
type Form = Omit<GuestRow, "id" | "stays" | "spent" | "last">;
const empty: Form = { name: "", phone: "", email: "", country: "", document: "", preferences: "", notes: "", vip: false };

export function GuestForm({ initial, id, onDone }: { initial: Form; id: string | null; onDone: () => void }) {
  const t = useT();
  const [f, setF] = useState(initial);
  const act = useAction();
  const submit = (e: FormEvent) => { e.preventDefault(); act.exec(() => saveGuest(id, f), onDone, t("Хадгаллаа")); };
  const inp = (k: keyof Form, label: string, type = "text") => (
    <div><label className="label">{label}</label><input type={type} className="input" value={String(f[k])} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>
  );
  return (
    <form onSubmit={submit} className="space-y-4">
      {inp("name", `${t("Нэр")} *`)}
      <div className="grid grid-cols-2 gap-3">{inp("phone", `${t("Утас")} *`)}{inp("email", t("И-мэйл"), "email")}</div>
      <div className="grid grid-cols-2 gap-3">{inp("country", t("Улс"))}{inp("document", t("Паспорт / регистр"))}</div>
      <div><label className="label">{t("Хүсэлт, сонголт")}</label><textarea rows={2} className="input" value={f.preferences} onChange={(e) => setF({ ...f, preferences: e.target.value })} placeholder={t("Жишээ: 2-р давхар, тамхигүй, вегетариан")} /></div>
      <div><label className="label">{t("Дотоод тэмдэглэл")}</label><textarea rows={2} className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.vip} onChange={(e) => setF({ ...f, vip: e.target.checked })} /> VIP {t("зочин")}</label>
      {act.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{act.error}</p>}
      <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onDone}>{t("Болих")}</button><button className="btn-primary" disabled={act.pending}>{t("Хадгалах")}</button></div>
    </form>
  );
}

export function GuestsClient({ guests }: { guests: GuestRow[] }) {
  const t = useT();
  const [q, setQ] = useState("");
  const [vipOnly, setVipOnly] = useState(false);
  const [editing, setEditing] = useState<{ id: string | null; f: Form } | null>(null);
  const list = guests.filter((g) => (!vipOnly || g.vip) && (!q || `${g.name} ${g.phone} ${g.email} ${g.country}`.toLowerCase().includes(q.toLowerCase())));
  const repeat = guests.filter((g) => g.stays > 1).length;

  return (
    <>
      <PageHeader eyebrow="CRM" title={t("Зочид")} subtitle={t("{n} зочин · {r} давтан ирсэн · {v} VIP", { n: guests.length, r: repeat, v: guests.filter((g) => g.vip).length })}
        action={<button className="btn-primary" onClick={() => setEditing({ id: null, f: empty })}>{t("+ Шинэ зочин")}</button>} />
      <div className="card mb-4 flex flex-wrap items-center gap-3 p-3">
        <input className="input max-w-xs" placeholder={t("Нэр, утас, и-мэйлээр хайх…")} value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={vipOnly} onChange={(e) => setVipOnly(e.target.checked)} /> {t("Зөвхөн VIP")}</label>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-5 py-3">{t("Зочин")}</th><th className="px-5 py-3">{t("Улс")}</th><th className="px-5 py-3">{t("Хүсэлт, сонголт")}</th><th className="px-5 py-3 text-right">{t("Ирсэн")}</th><th className="px-5 py-3 text-right">{t("Нийт зарцуулсан")}</th><th className="px-5 py-3">{t("Сүүлд")}</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((g) => (
              <tr key={g.id} className="hover:bg-slate-50/60">
                <td className="px-5 py-3">
                  <Link href={`/admin/guests/${g.id}`} className="font-medium hover:text-brand-600 hover:underline">{g.name}</Link>
                  {g.vip && <span className="ml-2 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">VIP</span>}
                  <p className="text-xs text-slate-500">{g.phone}{g.email && ` · ${g.email}`}</p>
                </td>
                <td className="px-5 py-3">{g.country || "—"}</td>
                <td className="max-w-[240px] truncate px-5 py-3 text-xs text-slate-600">{g.preferences || "—"}</td>
                <td className="px-5 py-3 text-right tabular-nums">{g.stays}</td>
                <td className="px-5 py-3 text-right font-medium tabular-nums">{fmt(g.spent)}</td>
                <td className="px-5 py-3 text-xs">{g.last || "—"}</td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={6} className="px-5 py-12 text-center text-slate-500">{t("Зочин олдсонгүй. Захиалга үүсгэхэд зочин автоматаар бүртгэгдэнэ.")}</td></tr>}
          </tbody>
        </table>
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={t("Зочин")}>
        {editing && <GuestForm id={editing.id} initial={editing.f} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  );
}
