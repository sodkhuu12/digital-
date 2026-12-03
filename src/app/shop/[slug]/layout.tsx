import Link from "next/link";
import { CartButton } from "./cart-button";
import { LangSwitch, ThemeSwitch } from "@/components/prefs";
import { getT } from "@/i18n/server";
import { CartProvider } from "@/lib/store";
import { getShop } from "@/lib/server/shop";

export async function generateMetadata({ params }: LayoutProps<"/shop/[slug]">) {
  const { slug } = await params;
  const { org } = await getShop(slug);
  const t = await getT();
  return { title: { default: t("{name} — Аялал захиалах", { name: org.name }), template: `%s · ${org.name}` } };
}

export default async function ShopLayout({ children, params }: LayoutProps<"/shop/[slug]">) {
  const { slug } = await params;
  const { org } = await getShop(slug);
  const t = await getT();
  return (
    <CartProvider slug={org.slug}>
      <div className="min-h-screen bg-surface">
        <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-surface/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
            <Link href={`/shop/${org.slug}`} className="flex items-center gap-2.5 font-semibold tracking-tight">
              <span className="grid size-8 place-items-center rounded-[10px] bg-gradient-to-br from-brand-500 to-violet-600 text-sm text-white shadow-[0_4px_12px_-2px_rgba(61,99,242,0.5)]">{org.name.slice(0, 1)}</span>
              {org.name}
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link href={`/shop/${org.slug}`} className="hidden rounded-lg px-3 py-2 text-slate-600 transition hover:bg-slate-100 sm:block">{t("Аяллууд")}</Link>
              <LangSwitch />
              <span className="hidden sm:inline-flex"><ThemeSwitch /></span>
              <CartButton slug={org.slug} />
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
        <footer className="border-t border-slate-100 py-10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 text-sm text-slate-500">
            <p>© 2026 {org.name}</p>
            <p className="flex items-center gap-2">{t("Төлбөр")} <span className="rounded bg-[#00a0e3] px-1.5 py-0.5 text-[10px] font-bold text-white">QPay</span> · <Link href="/" className="hover:text-fg">{t("Digital Business")}</Link></p>
          </div>
        </footer>
      </div>
    </CartProvider>
  );
}
