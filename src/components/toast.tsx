"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Toast = { id: number; text: string; tone: "success" | "error" | "info" };
const Ctx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});

let seq = 0;

export function Toaster({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast["tone"] = "success") => {
    const id = ++seq;
    setItems((t) => [...t.slice(-3), { id, text, tone }]);
    setTimeout(() => setItems((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[min(360px,calc(100vw-2.5rem))] flex-col gap-2" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className="pointer-events-auto flex animate-slide-in items-start gap-3 rounded-2xl bg-ink/95 p-3.5 dark:bg-[#1c2438]/95 pr-4 text-sm text-white shadow-2xl ring-1 ring-white/10 backdrop-blur">
            <span
              className={`mt-0.5 grid size-5 shrink-0 animate-pop place-items-center rounded-full text-[11px] font-bold ${
                t.tone === "success" ? "bg-emerald-500" : t.tone === "error" ? "bg-rose-500" : "bg-brand-500"
              }`}
            >
              {t.tone === "success" ? "✓" : t.tone === "error" ? "!" : "i"}
            </span>
            <p className="leading-snug">{t.text}</p>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
