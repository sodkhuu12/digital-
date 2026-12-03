"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LangSwitch, ThemeSwitch, useT } from "./prefs";
import { Logo } from "./ui";

export function SiteHeader() {
  const t = useT();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const links = [["#features", "Боломжууд"], ["#qpay", "QPay"], ["#pricing", "Үнэ"], ["#faq", "Асуулт"]];
  return (
    <header className={`sticky top-0 z-40 transition duration-300 ${scrolled ? "border-b border-slate-200/70 bg-surface/80 backdrop-blur-xl" : "border-b border-transparent"}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        <Link href="/" aria-label={t("Нүүр")}><Logo /></Link>
        <nav className="hidden items-center gap-1 text-sm text-slate-600 md:flex">
          {links.map(([h, l]) => <a key={h} href={h} className="rounded-lg px-3 py-2 transition hover:bg-slate-100 hover:text-fg">{t(l)}</a>)}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <LangSwitch />
          <ThemeSwitch />
          <Link href="/login" className="btn px-3.5 text-slate-700 hover:bg-slate-100">{t("Нэвтрэх")}</Link>
          <Link href="/signup" className="btn-dark">{t("Үнэгүй эхлэх")}</Link>
        </div>
        <button onClick={() => setOpen((o) => !o)} className="grid size-10 place-items-center rounded-lg hover:bg-slate-100 md:hidden" aria-label={t("Цэс")} aria-expanded={open}>
          <span className="text-xl">{open ? "✕" : "☰"}</span>
        </button>
      </div>
      {open && (
        <div className="animate-fade-in border-t border-slate-100 bg-surface px-6 py-4 md:hidden">
          {links.map(([h, l]) => <a key={h} href={h} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-50">{t(l)}</a>)}
          <div className="mt-3 flex items-center gap-2 px-3">
            <LangSwitch />
            <ThemeSwitch />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href="/login" className="btn-ghost">{t("Нэвтрэх")}</Link>
            <Link href="/signup" className="btn-dark">{t("Үнэгүй эхлэх")}</Link>
          </div>
        </div>
      )}
    </header>
  );
}
