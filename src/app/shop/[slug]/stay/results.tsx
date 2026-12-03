"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { searchRooms } from "@/app/actions/shop";
import { useT } from "@/components/prefs";
import { fmt } from "@/lib/data";
import type { StayOption } from "@/lib/server/shop";
import { useCart } from "@/lib/store";

type State = { status: "loading" } | { status: "error"; error: string } | { status: "ok"; options: StayOption[]; nights: number };

export function StayResults({ slug, checkIn, checkOut, guests }: { slug: string; checkIn: string; checkOut: string; guests: number }) {
  const t = useT();
  const router = useRouter();
  const { addRoom } = useCart();
  const [state, setState] = useState<State>({ status: "loading" });
  const [rooms, setRooms] = useState<Record<string, number>>({});

  useEffect(() => {
    let live = true;
    searchRooms(slug, checkIn, checkOut).then((r) => {
      if (!live) return;
      setState(r.ok ? { status: "ok", options: r.options, nights: r.nights } : { status: "error", error: r.error });
    });
    return () => { live = false; };
  }, [slug, checkIn, checkOut]);

  if (state.status === "loading") return <div className="mt-6 grid gap-4">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-36" />)}</div>;
  if (state.status === "error") return <p className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{state.error}</p>;

  const fits = state.options.filter((o) => o.capacity * o.available >= guests);
  if (state.options.length === 0)
    return (
      <div className="py-16 text-center">
        <p className="text-5xl">🛌</p>
        <p className="mt-3 font-semibold">{t("Энэ хугацаанд сул өрөө алга")}</p>
        <p className="mt-1 text-sm text-slate-500">{t("Өөр огноо сонгоно уу.")}</p>
      </div>
    );

  return (
    <div className="mt-6 space-y-4">
      <p className="text-sm text-slate-500">{t("{n} шөнө · {g} зочин · {k} төрлийн өрөө сул", { n: state.nights, g: guests, k: state.options.length })}</p>
      {state.options.map((o, i) => {
        const need = Math.min(o.available, Math.max(1, Math.ceil(guests / o.capacity)));
        const count = rooms[o.key] ?? need;
        const enough = o.capacity * count >= guests;
        return (
          <div key={o.key} className={`card flex animate-fade-up flex-col overflow-hidden sm:flex-row ${fits.includes(o) ? "" : "opacity-70"}`} style={{ animationDelay: `${i * 60}ms` }}>
            <div className={`grid h-32 shrink-0 place-items-center bg-gradient-to-br sm:h-auto sm:w-48 ${o.gradient}`}><span className="text-6xl drop-shadow-lg">{o.emoji}</span></div>
            <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex-1">
                <p className="text-xs text-slate-500">{o.property}</p>
                <h3 className="text-lg font-semibold">{t(o.type)}</h3>
                <p className="mt-1 text-sm text-slate-500">👤 {t("{n} хүртэл зочин", { n: o.capacity })} · {o.available <= 2 ? <span className="font-medium text-rose-600">{t("Зөвхөн {n} өрөө үлдлээ", { n: o.available })}</span> : t("{n} өрөө сул", { n: o.available })}</p>
                {o.plan && <p className="mt-2 inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200">{o.plan}{o.includes && ` · ${o.includes}`}</p>}
                <details className="mt-2 text-xs text-slate-500">
                  <summary className="cursor-pointer hover:text-fg">{t("Шөнө тус бүрийн үнэ")}</summary>
                  <ul className="mt-1 grid grid-cols-2 gap-x-4 sm:grid-cols-3">{o.nightly.map((n) => <li key={n.date} className="flex justify-between"><span>{n.date.slice(5)}</span><span className="tabular-nums">{fmt(n.price)}</span></li>)}</ul>
                </details>
              </div>
              <div className="sm:w-56 sm:text-right">
                <p className="text-2xl font-semibold tabular-nums text-brand-700">{fmt(o.total * count)}</p>
                <p className="text-xs text-slate-500">{t("{n} шөнө", { n: state.nights })} × {t("{r} өрөө", { r: count })} · {fmt(Math.round(o.total / state.nights))}{t("/шөнө")}</p>
                <div className="mt-3 flex items-center gap-2 sm:justify-end">
                  <select className="input w-auto py-2" value={count} onChange={(e) => setRooms({ ...rooms, [o.key]: Number(e.target.value) })} aria-label={t("Өрөөний тоо")}>
                    {Array.from({ length: o.available }, (_, k) => k + 1).map((k) => <option key={k} value={k}>{t("{r} өрөө", { r: k })}</option>)}
                  </select>
                  <button
                    className="btn-primary"
                    disabled={!enough}
                    title={enough ? "" : t("{n} хүнд дор хаяж {r} өрөө хэрэгтэй", { n: guests, r: Math.ceil(guests / o.capacity) })}
                    onClick={() => {
                      addRoom({ property: o.property, type: o.type, checkIn, checkOut, rooms: count, guests, total: o.total * count });
                      router.push(`/shop/${slug}/cart`);
                    }}
                  >
                    {t("Сонгох")}
                  </button>
                </div>
                {!enough && <p className="mt-1 text-xs text-rose-600">{t("{n} хүнд дор хаяж {r} өрөө хэрэгтэй", { n: guests, r: Math.ceil(guests / o.capacity) })}</p>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
