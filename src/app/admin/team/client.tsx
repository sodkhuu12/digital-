"use client";

import { useState, type FormEvent } from "react";
import { addMember, changeRole, removeMember } from "@/app/actions/ops";
import { setMemberTitle } from "@/app/actions/pms";
import { useT } from "@/components/prefs";
import { Modal, PageHeader } from "@/components/ui";
import { fmtDateTime } from "@/lib/data";
import { useAction } from "@/components/use-action";
import { canAssignRole, permissionLabel, permissionTable, roleLabel, roleRank, type Role } from "@/lib/permissions";

type Member = { id: string; userId: string; name: string; email: string; role: Role; since: string; title: string };
type Log = { id: string; user: string; action: string; detail: string; at: string };
const roles: Role[] = ["owner", "admin", "member"];
const roleStyle: Record<Role, string> = {
  owner: "bg-amber-50 text-amber-800 ring-amber-600/30",
  admin: "bg-brand-50 text-brand-700 ring-brand-600/30",
  member: "bg-slate-100 text-slate-700 ring-slate-500/30",
};

export function TeamClient({ me, members, logs, canManage }: { me: { id: string; role: Role }; members: Member[]; logs: Log[]; canManage: boolean }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "member" as Role, password: "" });
  const add = useAction();
  const row = useAction();
  const t = useT();
  const assignable = roles.filter((r) => canAssignRole(me.role, "member", r));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    add.exec(() => addMember(form), () => { setOpen(false); setForm({ name: "", email: "", role: "member", password: "" }); }, t("Гишүүн нэмэгдлээ"));
  };

  return (
    <>
      <PageHeader
        title={t("Баг, эрх")}
        subtitle={t("{n} гишүүн · Эзэмшигч бүх эрхтэй, Админ өдөр тутмын удирдлага, Ажилтан зөвхөн ажлын хэсэг", { n: members.length })}
        action={canManage && <button className="btn-primary" onClick={() => { add.setError(""); setOpen(true); }}>+ {t("Гишүүн нэмэх")}</button>}
      />
      {row.error && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{row.error}</p>}

      <div className={`card overflow-x-auto ${row.pending ? "opacity-60" : ""}`}>
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-3">{t("Гишүүн")}</th><th className="px-4 py-3">{t("Эрх")}</th><th className="px-4 py-3">{t("Нэгдсэн")}</th><th className="px-4 py-3"></th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => {
              const isMe = m.userId === me.id;
              const editable = canManage && !isMe && roles.some((r) => r !== m.role && canAssignRole(me.role, m.role, r));
              const removable = canManage && !isMe && (me.role === "owner" || roleRank[m.role] < roleRank[me.role]);
              return (
                <tr key={m.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{m.name} {isMe && <span className="text-xs text-slate-400">{t("(та)")}</span>}</p>
                    <p className="text-xs text-slate-500">{m.email}</p>
                    {canManage ? (
                      <button
                        className="mt-0.5 text-xs text-brand-600 hover:underline"
                        onClick={() => { const v = prompt(t("Албан тушаал"), m.title); if (v !== null) row.exec(() => setMemberTitle(m.id, v), undefined, t("Хадгаллаа")); }}
                      >
                        {m.title || `+ ${t("Албан тушаал")}`}
                      </button>
                    ) : m.title && <p className="mt-0.5 text-xs text-slate-600">{m.title}</p>}
                  </td>
                  <td className="px-4 py-3">
                    {editable ? (
                      <select value={m.role} onChange={(e) => row.exec(() => changeRole(m.id, e.target.value), undefined, t("Эрх шинэчлэгдлээ"))} className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${roleStyle[m.role]}`} aria-label={t("Эрх солих")}>
                        {roles.filter((r) => r === m.role || canAssignRole(me.role, m.role, r)).map((r) => <option key={r} value={r}>{t(roleLabel[r])}</option>)}
                      </select>
                    ) : (
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${roleStyle[m.role]}`}>{t(roleLabel[m.role])}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{m.since}</td>
                  <td className="px-4 py-3 text-right">
                    {removable && (
                      <button onClick={() => confirm(t("{name}-г багаас хасах уу? Тэр шууд системээс гарна.", { name: m.name })) && row.exec(() => removeMember(m.id), undefined, t("Гишүүн хасагдлаа"))} className="rounded-lg px-2 py-1 text-xs text-rose-600 hover:bg-rose-50">{t("Хасах")}</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="mb-3 mt-10 font-semibold">{t("Эрхийн хүснэгт")}</h2>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-3">{t("Үйлдэл")}</th>{roles.map((r) => <th key={r} className="px-4 py-3 text-center">{t(roleLabel[r])}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {permissionTable.map(([p, allowed]) => (
              <tr key={p}>
                <td className="px-4 py-2.5">{t(permissionLabel[p])}</td>
                {roles.map((r) => <td key={r} className="px-4 py-2.5 text-center">{allowed.includes(r) ? <span className="text-emerald-600">✓</span> : <span className="text-slate-300">—</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {logs.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 font-semibold">{t("Үйлдлийн түүх (сүүлийн 30)")}</h2>
          <ul className="card divide-y divide-slate-100 text-sm">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
                <span className="w-36 text-xs text-slate-500">{fmtDateTime(l.at)}</span>
                <span className="font-medium">{l.user}</span>
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{l.action}</code>
                <span className="text-slate-600">{l.detail}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={t("Гишүүн нэмэх")}>
        <form onSubmit={submit} className="space-y-4">
          <div><label className="label">{t("Нэр *")}</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">{t("И-мэйл *")}</label><input type="email" className="input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div>
            <label className="label">{t("Эрх")}</label>
            <div className="grid grid-cols-3 gap-2">
              {roles.map((r) => (
                <button type="button" key={r} disabled={!assignable.includes(r)} onClick={() => setForm({ ...form, role: r })}
                  className={`rounded-xl p-3 text-sm font-medium ring-1 disabled:cursor-not-allowed disabled:opacity-40 ${form.role === r ? "bg-brand-50 ring-2 ring-brand-500" : "ring-slate-200"}`}>
                  {t(roleLabel[r])}
                </button>
              ))}
            </div>
            {me.role === "admin" && <p className="mt-1 text-xs text-slate-500">{t("Админ зөвхөн ажилтан нэмэх эрхтэй.")}</p>}
          </div>
          <div>
            <label className="label">{t("Түр нууц үг (шинэ хэрэглэгчид)")}</label>
            <input type="text" className="input" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={t("8+ тэмдэгт")} />
            <p className="mt-1 text-xs text-slate-500">{t("Гишүүн нэвтэрсний дараа “Тохиргоо” хэсгээс нууц үгээ солино.")}</p>
          </div>
          {add.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{add.error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">{t("Болих")}</button>
            <button className="btn-primary" disabled={add.pending}>{t("Нэмэх")}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
