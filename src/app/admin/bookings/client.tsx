"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createBooking, deleteBooking, recordPayment, setBookingStatus } from "@/app/actions/ops";
import { Modal, PageHeader, statusTone } from "@/components/ui";
import { useT } from "@/components/prefs";
import { useAction } from "@/components/use-action";
import { fmt, nightsBetween } from "@/lib/data";
import { applyDiscount, quoteRoom, type RateRule } from "@/lib/rates";

type RoomOpt = { id: string; number: string; type: string; property: string; price: number; capacity: number; status: string };
type TourOpt = { id: string; title: string; days: number; price: number };
type Row = {
  id: string; number: number; guest: string; phone: string; email: string; guests: number; label: string;
  checkIn: string; checkOut: string; total: number; paid: number; status: string; source: string; note: string;
};

const statuses = ["Хүлээгдэж буй", "Баталгаажсан", "Буудалласан", "Гарсан", "Цуцалсан"] as const;
const sources = ["Ресепшн", "Утас", "Онлайн дэлгүүр", "Booking.com", "Airbnb", "Аяллын агент"] as const;
const payMethods = ["Бэлэн", "Карт", "Шилжүүлэг", "QPay"] as const;
const pill: Record<string, string> = {
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  blue: "bg-brand-50 text-brand-700 ring-brand-600/20",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  slate: "bg-slate-100 text-slate-600 ring-slate-500/20",
  red: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

type Form = {
  guest: string; phone: string; email: string; kind: "room" | "tour"; roomId: string; tourId: string;
  checkIn: string; checkOut: string; guests: number; paid: number; source: (typeof sources)[number]; note: string;
  group: boolean; roomIds: string[]; groupName: string; promoCode: string; payMethod: (typeof payMethods)[number];
};

export function BookingsClient({ bookings, rooms, tours, canDelete, initialQuery = "", rates = [], promos = [] }: {
  bookings: Row[]; rooms: RoomOpt[]; tours: TourOpt[]; canDelete: boolean; initialQuery?: string; rates?: RateRule[]; promos?: { code: string; percent: number }[];
}) {
  const t = useT();
  const [filter, setFilter] = useState<string>("Бүгд");
  const [q, setQ] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [payFor, setPayFor] = useState<Row | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const create = useAction();
  const pay = useAction();
  const row = useAction();

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const openNew = () => {
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    setForm({
      guest: "", phone: "", email: "", kind: "room", roomId: rooms.find((r) => r.status === "Сул")?.id ?? "",
      tourId: tours[0]?.id ?? "", checkIn: today, checkOut: tomorrow, guests: 2, paid: 0, source: "Ресепшн", note: "",
      group: false, roomIds: [], groupName: "", promoCode: "", payMethod: "Бэлэн",
    });
    create.setError("");
    setOpen(true);
  };

  const room = rooms.find((r) => r.id === form?.roomId);
  const tour = tours.find((t) => t.id === form?.tourId);
  const nights = form?.checkIn && form.checkOut && form.checkOut > form.checkIn ? nightsBetween(form.checkIn, form.checkOut) : 0;
  const picked = !form ? [] : form.group ? rooms.filter((r) => form.roomIds.includes(r.id)) : room ? [room] : [];
  const gross = !form ? 0 : form.kind === "room" ? (nights ? picked.reduce((a, r) => a + quoteRoom(r, form.checkIn, form.checkOut, rates).total, 0) : 0) : (tour?.price ?? 0) * form.guests;
  const promo = promos.find((p) => p.code === form?.promoCode.trim().toUpperCase());
  const total = gross - (promo ? applyDiscount(gross, promo.percent) : 0);
  const toggleRoom = (id: string) => form && set("roomIds", form.roomIds.includes(id) ? form.roomIds.filter((x) => x !== id) : [...form.roomIds, id]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const { group, ...rest } = form;
    create.exec(() => createBooking({ ...rest, roomIds: group ? form.roomIds : [] }), () => setOpen(false), t("Захиалга үүслээ"));
  };

  const list = bookings.filter(
    (b) => (filter === "Бүгд" || b.status === filter) && (q === "" || `${b.guest} BK-${b.number} ${b.phone}`.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <>
      <PageHeader title={t("Захиалга (PMS)")} subtitle={t("Өрөө болон аяллын захиалгуудыг удирдах")} action={<button onClick={openNew} className="btn-primary">{t("+ Шинэ захиалга")}</button>} />

      <div className="card mb-4 flex flex-wrap items-center gap-3 p-3">
        <input className="input max-w-xs" placeholder={t("Нэр, дугаар, утсаар хайх…")} value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex flex-wrap gap-1">
          {["Бүгд", ...statuses].map((s) => (
            <button key={s} onClick={() => setFilter(s)} className={`rounded-lg px-3 py-1.5 text-sm ${filter === s ? "bg-fg text-surface" : "text-slate-600 hover:bg-slate-100"}`}>
              {t(s)} <span className="opacity-60">{s === "Бүгд" ? bookings.length : bookings.filter((b) => b.status === s).length}</span>
            </button>
          ))}
        </div>
      </div>
      {row.error && <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{row.error}</p>}

      <div className={`card overflow-x-auto ${row.pending ? "opacity-60" : ""}`}>
        <table className="w-full min-w-[900px] text-sm">
          <thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">{t("Дугаар")}</th>
              <th className="px-4 py-3">{t("Зочин")}</th>
              <th className="px-4 py-3">{t("Өрөө / Аялал")}</th>
              <th className="px-4 py-3">{t("Огноо")}</th>
              <th className="px-4 py-3">{t("Суваг")}</th>
              <th className="px-4 py-3 text-right">{t("Дүн / Төлсөн")}</th>
              <th className="px-4 py-3">{t("Төлөв")}</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50/60">
                <td className="px-4 py-3 font-mono text-xs">BK-{b.number}</td>
                <td className="px-4 py-3">
                  <Link href={`/admin/bookings/${b.id}`} className="font-medium text-fg hover:text-brand-600 hover:underline">{b.guest}</Link>
                  <p className="text-xs text-slate-500">{b.phone} · {t("{n} хүн", { n: b.guests })}</p>
                </td>
                <td className="px-4 py-3">{b.label}</td>
                <td className="px-4 py-3 text-xs">{b.checkIn} → {b.checkOut}</td>
                <td className="px-4 py-3 text-xs">{t(b.source)}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  <p className="font-semibold">{fmt(b.total)}</p>
                  <p className={`text-xs ${b.paid >= b.total ? "text-emerald-600" : "text-amber-600"}`}>{fmt(b.paid)}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={b.status}
                    disabled={row.pending}
                    onChange={(e) => row.exec(() => setBookingStatus(b.id, e.target.value), undefined, `BK-${b.number}: ${t(e.target.value)}`)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${pill[statusTone[b.status]]}`}
                    aria-label={t("Төлөв солих")}
                  >
                    {statuses.map((s) => <option key={s} value={s}>{t(s)}</option>)}
                  </select>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {b.paid < b.total && b.status !== "Цуцалсан" && (
                    <button onClick={() => { setPayFor(b); setPayAmount(b.total - b.paid); pay.setError(""); }} className="btn-ghost px-3 py-1.5 text-xs">{t("Төлбөр авах")}</button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => confirm(t("BK-{n} захиалгыг устгах уу? Буцаах боломжгүй.", { n: b.number })) && row.exec(() => deleteBooking(b.id), undefined, t("Захиалга устгагдлаа"))}
                      className="ml-1 rounded-lg px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50"
                      aria-label={t("Устгах")}
                    >
                      🗑
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-12 text-center text-slate-500">{t("Тохирох захиалга олдсонгүй")}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open && !!form} onClose={() => setOpen(false)} title={t("Шинэ захиалга")}>
        {form && (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              {(["room", "tour"] as const).map((k) => (
                <button type="button" key={k} onClick={() => set("kind", k)} className={`rounded-lg py-2 text-sm font-medium ${form.kind === k ? "bg-surface shadow-sm" : "text-slate-500"}`}>
                  {k === "room" ? `🛏️ ${t("Өрөө")}` : `🧭 ${t("Аялал")}`}
                </button>
              ))}
            </div>
            <div>
              <label className="label">{t("Зочны нэр")} *</label>
              <input className="input" value={form.guest} onChange={(e) => set("guest", e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">{t("Утас")} *</label>
                <input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} required />
              </div>
              <div>
                <label className="label">{t("И-мэйл")}</label>
                <input type="email" className="input" value={form.email} onChange={(e) => set("email", e.target.value)} />
              </div>
            </div>
            {form.kind === "room" && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.group} onChange={(e) => set("group", e.target.checked)} /> {t("Групп захиалга (олон өрөө)")}
              </label>
            )}
            {form.kind === "room" && form.group ? (
              <div className="space-y-3">
                <div>
                  <label className="label">{t("Группын нэр")}</label>
                  <input className="input" value={form.groupName} onChange={(e) => set("groupName", e.target.value)} placeholder={t("Жишээ: Хурлын баг")} />
                </div>
                <div>
                  <label className="label">{t("Өрөөнүүд")} ({form.roomIds.length})</label>
                  <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2 sm:grid-cols-3">
                    {rooms.map((r) => (
                      <label key={r.id} className={`flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs ${form.roomIds.includes(r.id) ? "bg-brand-50 text-brand-700" : "hover:bg-slate-50"}`}>
                        <input type="checkbox" checked={form.roomIds.includes(r.id)} onChange={() => toggleRoom(r.id)} />
                        <span><b>{r.number}</b> · {t(r.type)} · {r.capacity}👤</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            ) : form.kind === "room" ? (
              <div>
                <label className="label">{t("Өрөө")} *</label>
                <select className="input" value={form.roomId} onChange={(e) => set("roomId", e.target.value)}>
                  <option value="">{t("— Сонгох —")}</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.number} · {t(r.type)} · {r.property} · {t("{price}/шөнө", { price: fmt(r.price) })} {r.status !== "Сул" ? `(${t(r.status)})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="label">{t("Аялал")} *</label>
                <select className="input" value={form.tourId} onChange={(e) => set("tourId", e.target.value)}>
                  {tours.map((tr) => <option key={tr.id} value={tr.id}>{tr.title} · {t("{n} өдөр", { n: tr.days })} · {t("{price}/хүн", { price: fmt(tr.price) })}</option>)}
                </select>
              </div>
            )}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label">{t("Ирэх өдөр")}</label>
                <input type="date" className="input" value={form.checkIn} onChange={(e) => set("checkIn", e.target.value)} />
              </div>
              <div>
                <label className="label">{t("Гарах өдөр")}</label>
                <input type="date" className="input" value={form.checkOut} onChange={(e) => set("checkOut", e.target.value)} />
              </div>
              <div>
                <label className="label">{t("Хүний тоо")}</label>
                <input type="number" min={1} className="input" value={form.guests} onChange={(e) => set("guests", Number(e.target.value))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">{t("Суваг")}</label>
                <select className="input" value={form.source} onChange={(e) => set("source", e.target.value as Form["source"])}>
                  {sources.map((s) => <option key={s} value={s}>{t(s)}</option>)}
                </select>
              </div>
              <div>
                <label className="label">{t("Урамшууллын код")}</label>
                <input className="input uppercase" value={form.promoCode} onChange={(e) => set("promoCode", e.target.value)} placeholder="—" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">{t("Урьдчилгаа (₮)")}</label>
                <input type="number" min={0} step={1000} className="input" value={form.paid} onChange={(e) => set("paid", Number(e.target.value))} />
              </div>
              <div>
                <label className="label">{t("Төлбөрийн хэлбэр")}</label>
                <select className="input" value={form.payMethod} onChange={(e) => set("payMethod", e.target.value as Form["payMethod"])}>
                  {payMethods.map((m) => <option key={m} value={m}>{t(m)}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label">{t("Тэмдэглэл")}</label>
              <input className="input" value={form.note} onChange={(e) => set("note", e.target.value)} placeholder={t("Онцгой хүсэлт…")} />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
              <span className="text-sm text-slate-600">
                {form.kind === "room" ? t("{n} шөнө · {r} өрөө", { n: nights, r: picked.length }) : t("{n} хүн × {price}", { n: form.guests, price: fmt(tour?.price ?? 0) })}
                {promo && <span className="ml-2 text-emerald-600">−{promo.percent}%</span>}
                {form.promoCode && !promo && <span className="ml-2 text-rose-600">{t("Код олдсонгүй")}</span>}
              </span>
              <span className="text-lg font-bold">{fmt(total)}</span>
            </div>
            {create.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{create.error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost">{t("Болих")}</button>
              <button className="btn-primary" disabled={create.pending}>{create.pending ? t("Хадгалж байна…") : t("Захиалга үүсгэх")}</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!payFor} onClose={() => setPayFor(null)} title={`${t("Төлбөр авах")} · BK-${payFor?.number ?? ""}`}>
        {payFor && (
          <form onSubmit={(e) => { e.preventDefault(); pay.exec(() => recordPayment(payFor.id, payAmount), () => setPayFor(null), t("Төлбөр бүртгэгдлээ")); }} className="space-y-4">
            <p className="text-sm text-slate-600">{payFor.guest} · {t("Үлдэгдэл")} <b>{fmt(payFor.total - payFor.paid)}</b></p>
            <div>
              <label className="label">{t("Дүн (₮)")}</label>
              <input type="number" className="input" min={1} max={payFor.total - payFor.paid} value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} />
            </div>
            {pay.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{pay.error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayFor(null)} className="btn-ghost">{t("Болих")}</button>
              <button className="btn-primary" disabled={pay.pending}>{t("Төлбөр бүртгэх")}</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
