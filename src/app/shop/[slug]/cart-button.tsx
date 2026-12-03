"use client";

import Link from "next/link";
import { useT } from "@/components/prefs";
import { useCart } from "@/lib/store";

export function CartButton({ slug }: { slug: string }) {
  const { count } = useCart();
  const t = useT();
  return (
    <Link href={`/shop/${slug}/cart`} className="btn-dark relative" aria-label={t("Сагс")}>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6" /><circle cx="10" cy="20" r="1.2" /><circle cx="17" cy="20" r="1.2" /></svg>
      <span className="hidden sm:inline">{t("Сагс")}</span>
      {count > 0 && <span key={count} className="grid min-w-5 animate-pop place-items-center rounded-full bg-surface px-1 text-xs text-fg">{count}</span>}
    </Link>
  );
}
