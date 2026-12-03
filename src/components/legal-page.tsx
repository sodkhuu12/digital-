import Link from "next/link";
import { Logo } from "@/components/ui";

export type LegalSection = { h: string; p: string[] };

export function LegalPage({ title, updated, intro, sections, back }: { title: string; updated: string; intro: string; sections: LegalSection[]; back: string }) {
  return (
    <div className="min-h-screen bg-page">
      <header className="border-b border-slate-200/70">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link href="/"><Logo /></Link>
          <Link href="/" className="text-sm text-slate-500 hover:text-fg">← {back}</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl animate-fade-up px-6 py-12">
        <h1 className="text-3xl font-semibold tracking-tight text-fg">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{updated}</p>
        <p className="mt-6 leading-7 text-slate-600">{intro}</p>
        <div className="mt-10 space-y-8">
          {sections.map((s, i) => (
            <section key={s.h}>
              <h2 className="text-lg font-semibold text-fg">{i + 1}. {s.h}</h2>
              <div className="mt-2 space-y-2 leading-7 text-slate-600">{s.p.map((x) => <p key={x}>{x}</p>)}</div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
