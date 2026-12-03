"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { recordPayment, setBookingStatus, type Result } from "@/app/actions/ops";
import { addFolioCharge, cancelBooking, moveRoom, refundBooking, updateBooking } from "@/app/actions/pms";
import { Badge, Modal, statusTone } from "@/components/ui";
import { useT } from "@/components/prefs";
import { useAction } from "@/components/use-action";
import { fmt } from "@/lib/data";

type Booking = {
  id: string; number: number; guest: string; phone: string; email: string; guests: number; checkIn: string; checkOut: string; nights: number;
  status: string; source: string; note: string; groupName: string; promoCode: string; discount: number; total: number; paid: number;
  guestId: string | null; roomId: string | null; label: string; createdAt: string; vip: boolean; preferences: string;
};
type Line = { id: string; kind: string; description: string; amount: number; method: string; userName: string; createdAt: string };
type Dialog = null | "edit" | "move" | "charge" | "pay" | "refund" | "cancel";
const METHODS = ["Бэлэн", "Карт", "Шилжүүлэг", "QPay"];

export function FolioClient({ org, booking: b, lines, rooms, group, canRefund }: {
  org: { name: string; vatPct: number }; booking: Booking; lines: Line[]; rooms: { id: string; label: string }[];
  group: { id: string; number: number; label: string; status: string; balance: number }[]; canRefund: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const act = useAction();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [edit, setEdit] = useState({ guest: b.guest, phone: b.phone, email: b.email, checkIn: b.checkIn, checkOut: b.checkOut, guests: b.guests, note: b.note, groupName: b.groupName });
  const [roomId, setRoomId] = useState(rooms[0]?.id ?? "");
  const [charge, setCharge] = useState({ description: "", amount: 0 });
  const balance = b.total - b.paid;
  const [pay, setPay] = useState({ amount: Math.max(0, balance), method: "Бэлэн" });
  const [refund, setRefund] = useState({ amount: Math.max(0, -balance), method: "Бэлэн", reason: "" });
  const [fee, setFee] = useState(0);

  const active = ["Хүлээгдэж буй", "Баталгаажсан", "Буудалласан"].includes(b.status);
  const go = (e: FormEvent, fn: () => Promise<Result<unknown>>, msg: string) => {
    e.preventDefault();
    act.exec(fn, () => { setDialog(null); router.refresh(); }, msg);
  };
  const open = (d: Dialog) => { act.setError(""); setDialog(d); };

  const charges = lines.filter((l) => l.kind === "charge");
  const payments = lines.filter((l) => l.kind !== "charge");

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 animate-fade-up">
        <div>
          <p className="font-mono text-xs text-brand-600">BK-{b.number}{b.groupName && ` · ${t("Групп")}: ${b.groupName}`}</p>
          <h1 className="mt-1 flex items-center gap-2 text-[26px] font-semibold tracking-tight text-fg">
            {b.guest} {b.vip && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">VIP</span>}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{b.label} · {b.checkIn} → {b.checkOut} · {t("{n} шөнө", { n: b.nights })} · {t("{n} хүн", { n: b.guests })}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={statusTone[b.status]}>{t(b.status)}</Badge>
          {b.status === "Баталгаажсан" || b.status === "Хүлээгдэж буй" ? (
            <button className="btn-primary" disabled={act.pending} onClick={() => act.exec(() => setBookingStatus(b.id, "Буудалласан"), () => router.refresh(), t("Зочин буудаллалаа"))}>{t("Буудаллуулах")}</button>
          ) : null}
          {b.status === "Буудалласан" && (
            <button className="btn-primary" disabled={act.pending} onClick={() => balance > 0 && !confirm(t("Үлдэгдэл {amount} байна. Гаргах уу?", { amount: fmt(balance) })) ? null : act.exec(() => setBookingStatus(b.id, "Гарсан"), () => router.refresh(), t("Зочин гарлаа"))}>{t("Гаргах")}</button>
          )}
          <button className="btn-ghost" onClick={() => window.print()}>🖨 {t("Нэхэмжлэх")}</button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card animate-fade-up print-area p-5 sm:p-6">
            <div className="mb-4 hidden items-start justify-between print:flex">
              <div><p className="text-lg font-bold">{org.name}</p><p className="text-sm">{t("Нэхэмжлэх")} BK-{b.number}</p></div>
              <div className="text-right text-sm"><p>{b.guest}</p><p>{b.phone}</p><p>{b.checkIn} → {b.checkOut}</p></div>
            </div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-fg">{t("Тооцоо (folio)")}</h2>
              {active && <button className="btn-ghost px-3 py-1.5 text-xs print:hidden" onClick={() => open("charge")}>+ {t("Нэмэлт төлбөр")}</button>}
            </div>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {charges.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 pr-3 text-xs text-slate-500">{l.createdAt.slice(0, 10)}</td>
                    <td className="py-2.5">{l.description}{l.userName && <span className="ml-1 text-xs text-slate-400">· {l.userName}</span>}</td>
                    <td className={`py-2.5 text-right tabular-nums ${l.amount < 0 ? "text-rose-600" : ""}`}>{fmt(l.amount)}</td>
                  </tr>
                ))}
                {b.discount > 0 && (
                  <tr><td /><td className="py-2.5 text-emerald-600">{t("Хөнгөлөлт")} {b.promoCode && `(${b.promoCode})`}</td><td className="py-2.5 text-right tabular-nums text-emerald-600">−{fmt(b.discount)}</td></tr>
                )}
                <tr className="font-semibold"><td /><td className="py-2.5">{t("Нийт")}</td><td className="py-2.5 text-right tabular-nums">{fmt(b.total)}</td></tr>
                {payments.map((l) => (
                  <tr key={l.id} className={l.kind === "refund" ? "text-rose-600" : "text-emerald-700"}>
                    <td className="py-2.5 pr-3 text-xs text-slate-500">{l.createdAt.slice(0, 10)}</td>
                    <td className="py-2.5">{l.kind === "refund" ? `${t("Буцаалт")}: ` : ""}{t(l.description)} {l.method && <span className="text-xs opacity-70">· {t(l.method)}</span>}</td>
                    <td className="py-2.5 text-right tabular-nums">{l.kind === "refund" ? "+" : "−"}{fmt(l.amount)}</td>
                  </tr>
                ))}
                <tr className="text-base font-bold">
                  <td /><td className="py-3">{balance >= 0 ? t("Үлдэгдэл") : t("Буцаах дүн")}</td>
                  <td className={`py-3 text-right tabular-nums ${balance > 0 ? "text-amber-600" : balance < 0 ? "text-rose-600" : "text-emerald-600"}`}>{fmt(Math.abs(balance))}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-3 hidden text-xs print:block">{t("НӨАТ {n}% багтсан", { n: org.vatPct })}</p>
            <div className="mt-4 flex flex-wrap gap-2 print:hidden">
              {balance > 0 && b.status !== "Цуцалсан" && <button className="btn-primary" onClick={() => { setPay({ amount: balance, method: "Бэлэн" }); open("pay"); }}>{t("Төлбөр авах")}</button>}
              {canRefund && b.paid > 0 && <button className="btn-ghost" onClick={() => { setRefund({ amount: Math.max(0, -balance) || b.paid, method: "Бэлэн", reason: "" }); open("refund"); }}>{t("Буцаалт")}</button>}
            </div>
          </div>

          {group.length > 0 && (
            <div className="card animate-fade-up p-5">
              <h2 className="mb-3 font-semibold text-fg">{t("Группын бусад өрөө")}</h2>
              <ul className="divide-y divide-slate-100 text-sm">
                {group.map((g) => (
                  <li key={g.id} className="flex items-center justify-between py-2">
                    <Link href={`/admin/bookings/${g.id}`} className="font-medium text-brand-600 hover:underline">BK-{g.number} · {t("Өрөө {n}", { n: g.label })}</Link>
                    <span className="flex items-center gap-3"><Badge tone={statusTone[g.status]}>{t(g.status)}</Badge><span className="tabular-nums text-slate-500">{fmt(g.balance)}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card animate-fade-up space-y-3 p-5 text-sm">
            <div className="flex items-center justify-between"><h2 className="font-semibold text-fg">{t("Мэдээлэл")}</h2>{active && <button className="text-xs font-medium text-brand-600 hover:underline" onClick={() => open("edit")}>{t("Засах")}</button>}</div>
            <Info k={t("Утас")} v={b.phone} />
            <Info k={t("И-мэйл")} v={b.email || "—"} />
            <Info k={t("Суваг")} v={t(b.source)} />
            <Info k={t("Үүсгэсэн")} v={b.createdAt} />
            {b.note && <Info k={t("Тэмдэглэл")} v={b.note} />}
            {b.preferences && <Info k={t("Зочны хүсэлт")} v={b.preferences} />}
            {b.guestId && <Link href={`/admin/guests/${b.guestId}`} className="inline-block text-xs font-medium text-brand-600 hover:underline">{t("Зочны түүх харах")} →</Link>}
          </div>
          {active && (
            <div className="card animate-fade-up space-y-2 p-5">
              <h2 className="mb-1 font-semibold text-fg">{t("Үйлдэл")}</h2>
              {b.roomId && <button className="btn-ghost w-full justify-start" onClick={() => open("move")}>⇄ {t("Өрөө шилжүүлэх")}</button>}
              {b.status !== "Буудалласан" && <button className="btn-ghost w-full justify-start text-rose-600" onClick={() => open("cancel")}>✕ {t("Захиалга цуцлах")}</button>}
            </div>
          )}
        </div>
      </div>

      <Modal open={dialog === "edit"} onClose={() => setDialog(null)} title={t("Захиалга засах")}>
        <form onSubmit={(e) => go(e, () => updateBooking(b.id, edit), t("Хадгаллаа"))} className="space-y-4">
          <Field label={t("Зочны нэр")}><input className="input" value={edit.guest} onChange={(e) => setEdit({ ...edit, guest: e.target.value })} required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("Утас")}><input className="input" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} required /></Field>
            <Field label={t("И-мэйл")}><input type="email" className="input" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label={t("Ирэх өдөр")}><input type="date" className="input" value={edit.checkIn} onChange={(e) => setEdit({ ...edit, checkIn: e.target.value })} /></Field>
            <Field label={t("Гарах өдөр")}><input type="date" className="input" value={edit.checkOut} onChange={(e) => setEdit({ ...edit, checkOut: e.target.value })} /></Field>
            <Field label={t("Хүний тоо")}><input type="number" min={1} className="input" value={edit.guests} onChange={(e) => setEdit({ ...edit, guests: Number(e.target.value) })} /></Field>
          </div>
          <Field label={t("Группын нэр")}><input className="input" value={edit.groupName} onChange={(e) => setEdit({ ...edit, groupName: e.target.value })} /></Field>
          <Field label={t("Тэмдэглэл")}><input className="input" value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
          <p className="text-xs text-slate-500">{t("Огноо өөрчлөгдвөл байрны төлбөрийг улирлын үнээр дахин тооцно.")}</p>
          <Footer act={act} onClose={() => setDialog(null)} label={t("Хадгалах")} />
        </form>
      </Modal>

      <Modal open={dialog === "move"} onClose={() => setDialog(null)} title={t("Өрөө шилжүүлэх")}>
        <form onSubmit={(e) => go(e, () => moveRoom(b.id, roomId), t("Өрөө шилжүүллээ"))} className="space-y-4">
          <Field label={t("Шинэ өрөө")}>
            <select className="input" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
              {rooms.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </Field>
          <p className="text-xs text-slate-500">{t("Үнэ хэвээр үлдэнэ. Буудалласан зочны хуучин өрөө цэвэрлэгээнд шилжинэ.")}</p>
          <Footer act={act} onClose={() => setDialog(null)} label={t("Шилжүүлэх")} />
        </form>
      </Modal>

      <Modal open={dialog === "charge"} onClose={() => setDialog(null)} title={t("Нэмэлт төлбөр")}>
        <form onSubmit={(e) => go(e, () => addFolioCharge(b.id, charge), t("Нэмэгдлээ"))} className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {["Мини бар", "Угаалга", "Нэмэлт ор", "Трансфер", "Өглөөний цай", "Хожуу гаралт"].map((x) => (
              <button type="button" key={x} onClick={() => setCharge({ ...charge, description: t(x) })} className="rounded-full bg-slate-100 px-3 py-1 text-xs hover:bg-slate-200">{t(x)}</button>
            ))}
          </div>
          <Field label={t("Тайлбар")}><input className="input" value={charge.description} onChange={(e) => setCharge({ ...charge, description: e.target.value })} required /></Field>
          <Field label={t("Дүн (₮)")}><input type="number" min={1} className="input" value={charge.amount} onChange={(e) => setCharge({ ...charge, amount: Number(e.target.value) })} /></Field>
          <Footer act={act} onClose={() => setDialog(null)} label={t("Нэмэх")} />
        </form>
      </Modal>

      <Modal open={dialog === "pay"} onClose={() => setDialog(null)} title={t("Төлбөр авах")}>
        <form onSubmit={(e) => go(e, () => recordPayment(b.id, pay.amount, pay.method), t("Төлбөр бүртгэгдлээ"))} className="space-y-4">
          <Field label={t("Дүн (₮)")}><input type="number" min={1} max={balance} className="input" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: Number(e.target.value) })} /></Field>
          <Methods value={pay.method} onChange={(m) => setPay({ ...pay, method: m })} />
          <Footer act={act} onClose={() => setDialog(null)} label={t("Төлбөр бүртгэх")} />
        </form>
      </Modal>

      <Modal open={dialog === "refund"} onClose={() => setDialog(null)} title={t("Буцаалт")}>
        <form onSubmit={(e) => go(e, () => refundBooking(b.id, refund), t("Буцаалт бүртгэгдлээ"))} className="space-y-4">
          <Field label={t("Дүн (₮)")}><input type="number" min={1} max={b.paid} className="input" value={refund.amount} onChange={(e) => setRefund({ ...refund, amount: Number(e.target.value) })} /></Field>
          <Methods value={refund.method} onChange={(m) => setRefund({ ...refund, method: m })} />
          <Field label={t("Шалтгаан")}><input className="input" value={refund.reason} onChange={(e) => setRefund({ ...refund, reason: e.target.value })} required /></Field>
          <Footer act={act} onClose={() => setDialog(null)} label={t("Буцаах")} />
        </form>
      </Modal>

      <Modal open={dialog === "cancel"} onClose={() => setDialog(null)} title={t("Захиалга цуцлах")}>
        <form onSubmit={(e) => go(e, () => cancelBooking(b.id, fee), t("Захиалга цуцлагдлаа"))} className="space-y-4">
          <p className="text-sm text-slate-600">{t("Өрөө чөлөөлөгдөнө. Төлсөн дүн хураамжаас их бол илүүг “Буцаалт”-аар буцаана.")}</p>
          <Field label={t("Цуцлалтын хураамж (₮)")}><input type="number" min={0} className="input" value={fee} onChange={(e) => setFee(Number(e.target.value))} /></Field>
          <Footer act={act} onClose={() => setDialog(null)} label={t("Цуцлах")} />
        </form>
      </Modal>
    </>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-4"><span className="text-slate-500">{k}</span><span className="text-right font-medium text-fg">{v}</span></div>;
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><label className="label">{label}</label>{children}</div>;
}
function Methods({ value, onChange }: { value: string; onChange: (m: string) => void }) {
  const t = useT();
  return (
    <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1">
      {METHODS.map((m) => <button type="button" key={m} onClick={() => onChange(m)} className={`rounded-lg py-2 text-xs font-medium ${value === m ? "bg-surface shadow-sm" : "text-slate-500"}`}>{t(m)}</button>)}
    </div>
  );
}
function Footer({ act, onClose, label }: { act: { pending: boolean; error: string }; onClose: () => void; label: string }) {
  const t = useT();
  return (
    <>
      {act.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{act.error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="btn-ghost">{t("Болих")}</button>
        <button className="btn-primary" disabled={act.pending}>{act.pending ? t("Хадгалж байна…") : label}</button>
      </div>
    </>
  );
}
