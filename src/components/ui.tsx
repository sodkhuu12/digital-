import type { ReactNode } from "react";

export { Modal } from "./modal";
export { BRAND, Logo, LogoMark } from "./logo";

const tones: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  blue: "bg-brand-50 text-brand-700 ring-brand-600/15",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  red: "bg-rose-50 text-rose-700 ring-rose-600/15",
  slate: "bg-slate-100 text-slate-600 ring-slate-500/15",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/15",
};
const dots: Record<string, string> = {
  green: "bg-emerald-500", blue: "bg-brand-500", amber: "bg-amber-500", red: "bg-rose-500", slate: "bg-slate-400", violet: "bg-violet-500",
};

export function Badge({ tone = "slate", children, dot = true }: { tone?: string; children: ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone] ?? tones.slate}`}>
      {dot && <span className={`size-1.5 rounded-full ${dots[tone] ?? dots.slate}`} />}
      {children}
    </span>
  );
}

export const statusTone: Record<string, string> = {
  "Хүлээгдэж буй": "amber",
  Баталгаажсан: "blue",
  Буудалласан: "green",
  Гарсан: "slate",
  Цуцалсан: "red",
  Сул: "green",
  Захиалгатай: "blue",
  Цэвэрлэгээ: "amber",
  Засвар: "red",
};

export function PageHeader({ title, subtitle, action, eyebrow }: { title: string; subtitle?: string; action?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-7 flex animate-fade-up flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-brand-600">{eyebrow}</p>}
        <h1 className="text-[26px] font-semibold tracking-tight text-fg">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, hint, icon, accent = "brand", delay = 0 }: { label: string; value: ReactNode; hint?: string; icon: ReactNode; accent?: "brand" | "emerald" | "amber" | "violet" | "rose"; delay?: number }) {
  const acc = {
    brand: "from-brand-500/15 to-brand-500/0 text-brand-600",
    emerald: "from-emerald-500/15 to-emerald-500/0 text-emerald-600",
    amber: "from-amber-500/20 to-amber-500/0 text-amber-600",
    violet: "from-violet-500/15 to-violet-500/0 text-violet-600",
    rose: "from-rose-500/15 to-rose-500/0 text-rose-600",
  }[accent];
  return (
    <div className="card card-hover relative animate-fade-up overflow-hidden p-5" style={{ animationDelay: `${delay}ms` }}>
      <div className={`pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-gradient-to-br ${acc} blur-xl`} />
      <div className="relative flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`grid size-9 place-items-center rounded-xl bg-surface text-lg ring-1 ring-slate-200/80 ${acc.split(" ").pop()}`}>{icon}</span>
      </div>
      <p className="relative mt-3 text-[28px] font-semibold tabular-nums tracking-tight">{value}</p>
      {hint && <p className="relative mt-1 truncate text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card grid animate-fade-in place-items-center px-6 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-slate-50 text-3xl ring-1 ring-slate-200">{icon}</span>
      <p className="mt-4 font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Alert({ children, tone = "red" }: { children: ReactNode; tone?: "red" | "amber" | "green" }) {
  const t = { red: "bg-rose-50 text-rose-700 ring-rose-200", amber: "bg-amber-50 text-amber-800 ring-amber-200", green: "bg-emerald-50 text-emerald-700 ring-emerald-200" }[tone];
  return <p className={`animate-fade-in rounded-xl p-3 text-sm ring-1 ${t}`}>{children}</p>;
}
