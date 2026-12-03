"use client";

import Link from "next/link";
import { useT } from "@/components/prefs";
import { useCart } from "@/lib/store";

export function CartButton({ slug }: { slug: string }) {
  const { lines } = useCart();
  const t = useT();
  const count = lines.reduce((a, l) => a + l.qty, 0);
  return (
    <Link href={`/shop/${slug}/cart`} className="btn-dark relative">
      {t("Сагс")}
      {count > 0 && <span key={count} className="grid min-w-5 animate-pop place-items-center rounded-full bg-surface px-1 text-xs text-fg">{count}</span>}
    </Link>
  );
}
