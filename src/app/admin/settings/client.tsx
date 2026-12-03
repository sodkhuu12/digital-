"use client";

import { useState } from "react";
import { changePassword, changePlan } from "@/app/actions/ops";
import { renameProperty, updateOrgDetails } from "@/app/actions/pms";
import { LangSwitch } from "@/components/prefs";
import { useT } from "@/components/prefs";
import { useToast } from "@/components/toast";
import { PageHeader } from "@/components/ui";
import { useAction } from "@/components/use-action";
import { fmt, plans } from "@/lib/data";

type Props = {
  org: { name: string; slug: string; plan: string; vatPct: number; currency: string; phone: string; email: string; address: string; checkInTime: string; checkOutTime: string };
  properties: { name: string; rooms: number }[];
  me: { name: string; email: string; roleLabel: string };
  canOrg: boolean;
  canBilling: boolean;
  qpay: { enabled: boolean; mock: boolean; host: string; callback: string };
};

export function SettingsClient({ org, me, canOrg, canBilling, qpay, properties }: Props) {
  const [o, setO] = useState({ name: org.name, vatPct: org.vatPct, currency: org.currency as "MNT", phone: org.phone, email: org.email, address: org.address, checkInTime: org.checkInTime, checkOutTime: org.checkOutTime });
  const [pw, setPw] = useState({ current: "", next: "" });
  const toast = useToast();
  const t = useT();
  const setSaved = (m: string) => toast(m);
  const orgA = useAction();
  const pwA = useAction();
  const planA = useAction();

  return (
    <>
      <PageHeader title={t("Тохиргоо")} subtitle={t("Хувийн болон байгууллагын тохиргоо")} />
      
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-6">
          <h2 className="font-semibold">{t("Миний бүртгэл")}</h2>
          <p className="mt-1 text-sm text-slate-500">{me.name} · {me.email} · <b>{t(me.roleLabel)}</b></p>
          <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); pwA.exec(() => changePassword(pw), () => { setPw({ current: "", next: "" }); setSaved(t("Нууц үг солигдлоо. Бусад төхөөрөмжөөс гаргалаа.")); }); }}>
            <div><label className="label">{t("Одоогийн нууц үг")}</label><input type="password" autoComplete="current-password" className="input" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required /></div>
            <div><label className="label">{t("Шинэ нууц үг (8+)")}</label><input type="password" autoComplete="new-password" minLength={8} className="input" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required /></div>
            {pwA.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{pwA.error}</p>}
            <button className="btn-primary" disabled={pwA.pending}>{t("Нууц үг солих")}</button>
          </form>
        </section>

        <section className={`card p-6 ${canOrg ? "" : "opacity-60"}`}>
          <h2 className="font-semibold">{t("Байгууллага")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("Онлайн дэлгүүр:")} <a className="text-brand-600 hover:underline" href={`/shop/${org.slug}`} target="_blank">/shop/{org.slug}</a></p>
          <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); orgA.exec(() => updateOrgDetails(o), () => setSaved(t("Байгууллагын тохиргоо хадгалагдлаа."))); }}>
            <fieldset disabled={!canOrg} className="space-y-3">
              <div><label className="label">{t("Нэр")}</label><input className="input" value={o.name} onChange={(e) => setO({ ...o, name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">{t("Утас")}</label><input className="input" value={o.phone} onChange={(e) => setO({ ...o, phone: e.target.value })} /></div>
                <div><label className="label">{t("И-мэйл")}</label><input type="email" className="input" value={o.email} onChange={(e) => setO({ ...o, email: e.target.value })} /></div>
              </div>
              <div><label className="label">{t("Хаяг")}</label><input className="input" value={o.address} onChange={(e) => setO({ ...o, address: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div><label className="label">{t("Валют")}</label><select className="input" value={o.currency} onChange={(e) => setO({ ...o, currency: e.target.value as "MNT" })}>{["MNT", "USD", "EUR", "CNY", "KRW"].map((c) => <option key={c}>{c}</option>)}</select></div>
                <div><label className="label">{t("НӨАТ (%)")}</label><input type="number" min={0} max={30} className="input" value={o.vatPct} onChange={(e) => setO({ ...o, vatPct: Number(e.target.value) })} /></div>
                <div><label className="label">{t("Ирэх цаг")}</label><input type="time" className="input" value={o.checkInTime} onChange={(e) => setO({ ...o, checkInTime: e.target.value })} /></div>
                <div><label className="label">{t("Гарах цаг")}</label><input type="time" className="input" value={o.checkOutTime} onChange={(e) => setO({ ...o, checkOutTime: e.target.value })} /></div>
              </div>
              {orgA.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{orgA.error}</p>}
              <button className="btn-primary" disabled={orgA.pending}>{t("Хадгалах")}</button>
            </fieldset>
            {!canOrg && <p className="text-xs text-slate-500">{t("Зөвхөн Эзэмшигч, Админ өөрчилнө.")}</p>}
          </form>
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="card animate-fade-up p-6">
          <h2 className="font-semibold">{t("Салбар, байршил")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("Өрөөнүүд салбараар бүлэглэгдэнэ. Шинэ салбарыг өрөө нэмэхдээ “Байршил” талбарт бичнэ.")}</p>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {properties.map((p) => (
              <li key={p.name} className="flex items-center justify-between py-2.5">
                <span><b>{p.name}</b> <span className="text-slate-500">· {t("{n} өрөө", { n: p.rooms })}</span></span>
                {canOrg && <button className="text-xs text-brand-600 hover:underline" onClick={() => { const v = prompt(t("Салбарын шинэ нэр"), p.name); if (v && v !== p.name) orgA.exec(() => renameProperty(p.name, v), undefined, t("Хадгаллаа")); }}>{t("Нэр солих")}</button>}
              </li>
            ))}
            {properties.length === 0 && <li className="py-4 text-slate-500">{t("Салбар алга")}</li>}
          </ul>
        </section>
        <section className="card animate-fade-up p-6">
          <h2 className="font-semibold">{t("Хэл")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("Интерфэйсийн хэлийг хэрэглэгч бүр өөрөө сонгоно (Монгол / English).")}</p>
          <div className="mt-4"><LangSwitch /></div>
        </section>
      </div>

      {canOrg && (
        <section className="card mt-6 animate-fade-up p-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#00a0e3] text-xs font-bold text-white">QPay</span>
            <div className="mr-auto">
              <h2 className="font-semibold">{t("QPay төлбөрийн холболт")}</h2>
              <p className="text-sm text-slate-500">{t("Онлайн дэлгүүр болон POS кассын QR төлбөр")}</p>
            </div>
            {qpay.mock ? (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">{t("Хөгжүүлэлтийн горим")}</span>
            ) : qpay.enabled ? (
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200"><span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />{t("Холбогдсон")}</span>
            ) : (
              <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">{t("Тохируулаагүй")}</span>
            )}
          </div>
          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">{t("API сервер")}</dt><dd className="mt-0.5 font-mono text-xs">{qpay.host}</dd></div>
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Callback URL</dt><dd className="mt-0.5 break-all font-mono text-xs">{qpay.callback}</dd></div>
          </dl>
          {!qpay.enabled && <p className="mt-3 text-xs text-slate-500">{t("Серверийн {env} файлд QPAY_CLIENT_ID, QPAY_CLIENT_SECRET, QPAY_INVOICE_CODE-г QPay-ээс авсан утгаар бөглөнө.").split("{env}").map((part, i) => <span key={i}>{i > 0 && <code>.env</code>}{part}</span>)}</p>}
          {qpay.mock && <p className="mt-3 text-xs text-slate-500">{t("QPAY_MOCK=1 — QPay руу хүсэлт явахгүй. Бодит төлбөр авахын тулд QPay мэдээллээ оруулаад QPAY_MOCK=0 болгоно.")}</p>}
        </section>
      )}

      <section className="mt-6">
        <h2 className="mb-3 font-semibold">{t("Багц, төлбөр")} {!canBilling && <span className="text-xs font-normal text-slate-500">· {t("зөвхөн Эзэмшигч өөрчилнө")}</span>}</h2>
        {planA.error && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{planA.error}</p>}
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((p) => {
            const current = p.name === org.plan;
            return (
              <div key={p.name} className={`card p-5 ${current ? "ring-2 ring-brand-500" : ""}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{p.name}</h3>
                  {current && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">{t("Одоогийн")}</span>}
                </div>
                <p className="mt-2 text-2xl font-bold">{p.price ? fmt(p.price) : t("Тохиролцоно")}<span className="text-sm font-normal text-slate-500">{p.price ? ` ${t("/сар")}` : ""}</span></p>
                <ul className="mt-3 space-y-1 text-xs text-slate-600">{p.features.slice(0, 4).map((f) => <li key={f}>✓ {t(f)}</li>)}</ul>
                {canBilling && !current && (
                  <button disabled={planA.pending} onClick={() => confirm(t("{plan} багц руу шилжих үү?", { plan: p.name })) && planA.exec(() => changePlan(p.name), () => setSaved(t("{plan} багц идэвхжлээ.", { plan: p.name })))} className="btn-ghost mt-4 w-full">
                    {t("Шилжих")}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
