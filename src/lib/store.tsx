"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

// Онлайн дэлгүүрийн сагс — хөтөч дээр, дэлгүүр бүрт тусдаа хадгална.
export type CartLine = { tourId: string; qty: number; date: string };

type Cart = {
  lines: CartLine[];
  ready: boolean;
  add: (tourId: string, qty: number, date: string) => void;
  update: (tourId: string, qty: number) => void;
  clear: () => void;
};

const Ctx = createContext<Cart | null>(null);

export function CartProvider({ slug, children }: { slug: string; children: ReactNode }) {
  const key = `cart:${slug}`;
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      // localStorage бол гадаад систем — hydration-ий дараа нэг удаа ачаална
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setLines(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, [key]);

  useEffect(() => {
    if (ready) localStorage.setItem(key, JSON.stringify(lines));
  }, [lines, ready, key]);

  const add = useCallback((tourId: string, qty: number, date: string) => {
    setLines((ls) => {
      const ex = ls.find((l) => l.tourId === tourId && l.date === date);
      return ex ? ls.map((l) => (l === ex ? { ...l, qty: l.qty + qty } : l)) : [...ls, { tourId, qty, date }];
    });
  }, []);
  const update = useCallback((tourId: string, qty: number) => {
    setLines((ls) => (qty <= 0 ? ls.filter((l) => l.tourId !== tourId) : ls.map((l) => (l.tourId === tourId ? { ...l, qty } : l))));
  }, []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(() => ({ lines, ready, add, update, clear }), [lines, ready, add, update, clear]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart must be used inside CartProvider");
  return v;
}
