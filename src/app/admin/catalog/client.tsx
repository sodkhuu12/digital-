"use client";

import { useState, type FormEvent } from "react";
import { savePosItem, saveTour } from "@/app/actions/ops";
import { useT } from "@/components/prefs";
import { Badge, Modal, PageHeader } from "@/components/ui";
import { useAction } from "@/components/use-action";
import { fmt } from "@/lib/data";

type Tour = {
  id: string; title: string; slug: string; location: string; days: number; price: number; seats: number;
  category: "Адал явдал" | "Амралт" | "Соёл" | "Аялал"; emoji: string; gradient: string; description: string; includes: string[]; active: boolean;
};
type Item = { id: string; name: string; price: number; category: "Хоол" | "Ундаа" | "Үйлчилгээ" | "Бэлэг"; emoji: string; active: boolean };

const gradients = ["from-amber-400 to-orange-600", "from-sky-400 to-blue-700", "from-rose-400 to-red-600", "from-emerald-400 to-green-700", "from-slate-400 to-indigo-700", "from-yellow-300 to-amber-700"];
const tourCats = ["Адал явдал", "Амралт", "Соёл", "Аялал"] as const;
const itemCats = ["Хоол", "Ундаа", "Үйлчилгээ", "Бэлэг"] as const;

export function CatalogClient({ tours, items, shopSlug }: { tours: Tour[]; items: Item[]; shopSlug: string }) {
  const [tab, setTab] = useState<"tours" | "items">("tours");
  const [tour, setTour] = useState<(Omit<Tour, "id"> & { id: string | null; includesText: string }) | null>(null);
  const [item, setItem] = useState<(Omit<Item, "id"> & { id: string | null }) | null>(null);
  const save = useAction();
  const t = useT();

  const submitTour = (e: FormEvent) => {
    e.preventDefault();
    if (!tour) return;
    const { id, includesText, ...rest } = tour;
    save.exec(() => saveTour(id, { ...rest, includes: includesText.split("\n").map((s) => s.trim()).filter(Boolean) }), () => setTour(null), t("Аялал хадгалагдлаа"));
  };
  const submitItem = (e: FormEvent) => {
    e.preventDefault();
    if (!item) return;
    const { id, ...rest } = item;
    save.exec(() => savePosItem(id, rest), () => setItem(null), t("Бараа хадгалагдлаа"));
  };

  return (
    <>
      <PageHeader
        title={t("Аялал, бараа")}
        subtitle={t("Онлайн дэлгүүрийн аялал болон POS-ын бараа үйлчилгээ")}
        action={
          <button className="btn-primary" onClick={() => {
            save.setError("");
            if (tab === "tours") setTour({ id: null, title: "", slug: "", location: "", days: 3, price: 500000, seats: 12, category: "Аялал", emoji: "🧭", gradient: gradients[1], description: "", includes: [], includesText: "", active: true });
            else setItem({ id: null, name: "", price: 10000, category: "Хоол", emoji: "🍽️", active: true });
          }}>
            + {tab === "tours" ? t("Аялал нэмэх") : t("Бараа нэмэх")}
          </button>
        }
      />
      <div className="mb-4 inline-flex rounded-xl bg-surface p-1 ring-1 ring-slate-200">
        {([["tours", `🧭 ${t("Аялал ({n})", { n: tours.length })}`], ["items", `🧾 ${t("POS бараа ({n})", { n: items.length })}`]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === k ? "bg-fg text-surface" : "text-slate-600"}`}>{l}</button>
        ))}
      </div>

      {tab === "tours" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tours.map((tr) => (
            <div key={tr.id} className={`card overflow-hidden ${tr.active ? "" : "opacity-60"}`}>
              <div className={`grid h-24 place-items-center bg-gradient-to-br text-5xl ${tr.gradient}`}>{tr.emoji}</div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{tr.title}</p>
                  <Badge tone={tr.active ? "green" : "slate"}>{tr.active ? t("Идэвхтэй") : t("Нуусан")}</Badge>
                </div>
                <p className="text-xs text-slate-500">{t("{location} · {days} өдөр · {seats} суудал", { location: tr.location, days: tr.days, seats: tr.seats })}</p>
                <p className="mt-2 font-bold text-brand-700">{fmt(tr.price)}</p>
                <div className="mt-3 flex gap-2 text-xs">
                  <button onClick={() => { save.setError(""); setTour({ ...tr, includesText: tr.includes.join("\n") }); }} className="btn-ghost px-3 py-1.5 text-xs">✎ {t("Засах")}</button>
                  <a href={`/shop/${shopSlug}/tour/${tr.slug}`} target="_blank" className="btn-ghost px-3 py-1.5 text-xs">{t("Харах")} ↗</a>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="px-4 py-3">{t("Бараа")}</th><th className="px-4 py-3">{t("Ангилал")}</th><th className="px-4 py-3 text-right">{t("Үнэ")}</th><th className="px-4 py-3">{t("Төлөв")}</th><th className="px-4 py-3"></th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((i) => (
                <tr key={i.id} className={i.active ? "" : "opacity-50"}>
                  <td className="px-4 py-2.5">{i.emoji} {i.name}</td>
                  <td className="px-4 py-2.5">{t(i.category)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{fmt(i.price)}</td>
                  <td className="px-4 py-2.5"><Badge tone={i.active ? "green" : "slate"}>{i.active ? t("Идэвхтэй") : t("Идэвхгүй")}</Badge></td>
                  <td className="px-4 py-2.5 text-right"><button onClick={() => { save.setError(""); setItem({ ...i }); }} className="rounded-lg px-2 py-1 text-xs text-slate-600 hover:bg-slate-100">✎ {t("Засах")}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!tour} onClose={() => setTour(null)} title={tour?.id ? t("Аялал засах") : t("Аялал нэмэх")}>
        {tour && (
          <form onSubmit={submitTour} className="space-y-3">
            <div className="grid grid-cols-[1fr_80px] gap-3">
              <div><label className="label">{t("Нэр *")}</label><input className="input" required value={tour.title} onChange={(e) => setTour({ ...tour, title: e.target.value })} /></div>
              <div><label className="label">{t("Эможи")}</label><input className="input text-center" value={tour.emoji} onChange={(e) => setTour({ ...tour, emoji: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">{t("URL нэр (латин) *")}</label><input className="input" required value={tour.slug} onChange={(e) => setTour({ ...tour, slug: e.target.value })} placeholder="gobi-5" /></div>
              <div><label className="label">{t("Байршил *")}</label><input className="input" required value={tour.location} onChange={(e) => setTour({ ...tour, location: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-4 gap-3">
              <div><label className="label">{t("Өдөр")}</label><input type="number" min={1} className="input" value={tour.days} onChange={(e) => setTour({ ...tour, days: Number(e.target.value) })} /></div>
              <div className="col-span-2"><label className="label">{t("Үнэ / хүн (₮)")}</label><input type="number" min={1} step={1000} className="input" value={tour.price} onChange={(e) => setTour({ ...tour, price: Number(e.target.value) })} /></div>
              <div><label className="label">{t("Суудал")}</label><input type="number" min={1} className="input" value={tour.seats} onChange={(e) => setTour({ ...tour, seats: Number(e.target.value) })} /></div>
            </div>
            <div>
              <label className="label">{t("Ангилал")}</label>
              <select className="input" value={tour.category} onChange={(e) => setTour({ ...tour, category: e.target.value as Tour["category"] })}>{tourCats.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select>
            </div>
            <div>
              <label className="label">{t("Өнгө")}</label>
              <div className="flex gap-2">
                {gradients.map((g) => <button type="button" key={g} onClick={() => setTour({ ...tour, gradient: g })} className={`size-8 rounded-lg bg-gradient-to-br ${g} ${tour.gradient === g ? "ring-2 ring-fg ring-offset-2 ring-offset-surface" : ""}`} aria-label={g} />)}
              </div>
            </div>
            <div><label className="label">{t("Тайлбар *")}</label><textarea className="input min-h-20" required value={tour.description} onChange={(e) => setTour({ ...tour, description: e.target.value })} /></div>
            <div><label className="label">{t("Үнэд багтсан (мөр бүрт нэг)")}</label><textarea className="input min-h-20" value={tour.includesText} onChange={(e) => setTour({ ...tour, includesText: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={tour.active} onChange={(e) => setTour({ ...tour, active: e.target.checked })} className="accent-brand-600" /> {t("Онлайн дэлгүүрт харуулах")}</label>
            {save.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{save.error}</p>}
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setTour(null)} className="btn-ghost">{t("Болих")}</button><button className="btn-primary" disabled={save.pending}>{t("Хадгалах")}</button></div>
          </form>
        )}
      </Modal>

      <Modal open={!!item} onClose={() => setItem(null)} title={item?.id ? t("Бараа засах") : t("Бараа нэмэх")}>
        {item && (
          <form onSubmit={submitItem} className="space-y-3">
            <div className="grid grid-cols-[1fr_80px] gap-3">
              <div><label className="label">{t("Нэр *")}</label><input className="input" required value={item.name} onChange={(e) => setItem({ ...item, name: e.target.value })} /></div>
              <div><label className="label">{t("Эможи")}</label><input className="input text-center" value={item.emoji} onChange={(e) => setItem({ ...item, emoji: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">{t("Үнэ (₮)")}</label><input type="number" min={1} step={500} className="input" value={item.price} onChange={(e) => setItem({ ...item, price: Number(e.target.value) })} /></div>
              <div><label className="label">{t("Ангилал")}</label><select className="input" value={item.category} onChange={(e) => setItem({ ...item, category: e.target.value as Item["category"] })}>{itemCats.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select></div>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={item.active} onChange={(e) => setItem({ ...item, active: e.target.checked })} className="accent-brand-600" /> {t("POS-д идэвхтэй")}</label>
            {save.error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{save.error}</p>}
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setItem(null)} className="btn-ghost">{t("Болих")}</button><button className="btn-primary" disabled={save.pending}>{t("Хадгалах")}</button></div>
          </form>
        )}
      </Modal>
    </>
  );
}
