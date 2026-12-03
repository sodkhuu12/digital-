"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

// Онлайн дэлгүүрийн сагс — хөтөч дээр, дэлгүүр бүрт тусдаа хадгална. Өрөө болон аялал хоёуланг агуулна.
export type TourLine = { kind: "tour"; tourId: string; qty: number; date: string };
export type RoomLine = { kind: "room"; property: string; type: string; checkIn: string; checkOut: string; rooms: number; guests: number; total: number };
export type CartLine = TourLine | RoomLine;
export type Promo = { code: string; percent: number } | null;

export const lineId = (l: CartLine) => (l.kind === "tour" ? `t:${l.tourId}:${l.date}` : `r:${l.property}:${l.type}:${l.checkIn}:${l.checkOut}`);

type Cart = {
  lines: CartLine[];
  ready: boolean;
  count: number;
  promo: Promo;
  addTour: (tourId: string, qty: number, date: string) => void;
  addRoom: (line: Omit<RoomLine, "kind">) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  setPromo: (p: Promo) => void;
  clear: () => void;
};

const Ctx = createContext<Cart | null>(null);

/** Хуучин хувилбарын сагс ({tourId, qty, date}) -ыг шинэ хэлбэрт шилжүүлнэ */
function migrate(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((l): CartLine[] => {
    if (l?.kind === "room" && typeof l.checkIn === "string") return [l as RoomLine];
    if (typeof l?.tourId === "string" && typeof l?.date === "string") return [{ kind: "tour", tourId: l.tourId, qty: Number(l.qty) || 1, date: l.date }];
    return [];
  });
}

export function CartProvider({ slug, children }: { slug: string; children: ReactNode }) {
  const key = `cart:${slug}`;
  const [lines, setLines] = useState<CartLine[]>([]);
  const [promo, setPromo] = useState<Promo>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      const p = localStorage.getItem(`${key}:promo`);
      // localStorage бол гадаад систем — hydration-ий дараа нэг удаа ачаална
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setLines(migrate(JSON.parse(raw)));
      if (p) setPromo(JSON.parse(p));
    } catch {}
    setReady(true);
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(key, JSON.stringify(lines));
    if (promo) localStorage.setItem(`${key}:promo`, JSON.stringify(promo));
    else localStorage.removeItem(`${key}:promo`);
  }, [lines, promo, ready, key]);

  const addTour = useCallback((tourId: string, qty: number, date: string) => {
    setLines((ls) => {
      const id = lineId({ kind: "tour", tourId, qty, date });
      const ex = ls.find((l) => lineId(l) === id) as TourLine | undefined;
      return ex ? ls.map((l) => (l === ex ? { ...ex, qty: ex.qty + qty } : l)) : [...ls, { kind: "tour", tourId, qty, date }];
    });
  }, []);
  const addRoom = useCallback((line: Omit<RoomLine, "kind">) => {
    const next: RoomLine = { kind: "room", ...line };
    setLines((ls) => [...ls.filter((l) => lineId(l) !== lineId(next)), next]);
  }, []);
  const setQty = useCallback((id: string, qty: number) => {
    setLines((ls) =>
      qty <= 0
        ? ls.filter((l) => lineId(l) !== id)
        : ls.map((l) => (lineId(l) !== id ? l : l.kind === "tour" ? { ...l, qty } : { ...l, total: Math.round((l.total / l.rooms) * qty), rooms: qty, guests: Math.max(qty, l.guests) })),
    );
  }, []);
  const remove = useCallback((id: string) => setLines((ls) => ls.filter((l) => lineId(l) !== id)), []);
  const clear = useCallback(() => {
    setLines([]);
    setPromo(null);
  }, []);

  const count = lines.reduce((a, l) => a + (l.kind === "tour" ? l.qty : l.rooms), 0);
  const value = useMemo(() => ({ lines, ready, count, promo, addTour, addRoom, setQty, remove, setPromo, clear }), [lines, ready, count, promo, addTour, addRoom, setQty, remove, clear]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart must be used inside CartProvider");
  return v;
}
