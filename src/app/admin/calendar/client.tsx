"use client";

import { useRouter } from "next/navigation";
import { setBookingStatus } from "@/app/actions/ops";
import { useT } from "@/components/prefs";
import { useAction } from "@/components/use-action";
import { fmt } from "@/lib/data";

type Row = { id: string; number: number; guest: string; guests: number; label: string; due: number; status: string };
type ListProps = { title: string; rows: Row[]; empty: string; action: string; tone: string; pending: boolean; onAct: (id: string) => void };

function List({ title, rows, empty, action, tone, pending, onAct }: ListProps) {
  const t = useT();
  return (
    <div className="card animate-fade-up p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold text-fg">{title}</h2>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{rows.length}</span>
      </div>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">{empty}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-fg">#{r.number} · {r.guest}</p>
                <p className="text-xs text-slate-500">
                  {r.label} · {t("{n} зочин", { n: r.guests })}
                  {r.due > 0 && <span className="ml-1 font-medium text-amber-600">· {t("Үлдэгдэл")} {fmt(r.due)}</span>}
                </p>
              </div>
              <button className="btn-primary shrink-0 px-3 py-1.5 text-xs" disabled={pending} onClick={() => onAct(r.id)}>{action}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function FrontDesk({ arrivals, departures }: { arrivals: Row[]; departures: Row[] }) {
  const t = useT();
  const router = useRouter();
  const { pending, exec } = useAction();
  const act = (status: string, msg: string) => (id: string) => exec(() => setBookingStatus(id, status), () => router.refresh(), msg);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <List title={t("Өнөөдөр ирэх")} rows={arrivals} empty={t("Өнөөдөр ирэх зочин алга")} action={t("Буудаллуулах")} tone="bg-emerald-100 text-emerald-700" pending={pending} onAct={act("Буудалласан", t("Зочин буудаллалаа"))} />
      <List title={t("Өнөөдөр гарах")} rows={departures} empty={t("Өнөөдөр гарах зочин алга")} action={t("Гаргах")} tone="bg-amber-100 text-amber-700" pending={pending} onAct={act("Гарсан", t("Зочин гарлаа"))} />
    </div>
  );
}
