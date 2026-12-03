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
  const title = t("{name} — Өрөө, аялал онлайнаар захиалах", { name: org.name });
  const description = t("{name}: сул өрөө, аяллаа шууд хайж, QPay-ээр төлж баталгаажуулна.", { name: org.name });
  return {
    title: { absolute: title, template: `%s · ${org.name}` },
    description,
    alternates: { canonical: `/shop/${org.slug}` },
    openGraph: { title, description, url: `/shop/${org.slug}`, siteName: org.name, type: "website" },
  };
}

export default async function ShopLayout({ children, params }: LayoutProps<"/shop/[slug]">) {
  const { slug } = await params;
  const { org, roomTypes, tours } = await getShop(slug);
  const t = await getT();
  const base = `/shop/${org.slug}`;
  const links = [
    roomTypes.length > 0 && { href: `${base}/stay`, label: t("Өрөө захиалах") },
    tours.length > 0 && { href: `${base}#tours`, label: t("Аяллууд") },
    { href: `${base}/order`, label: t("Захиалга шалгах") },
  ].filter((x): x is { href: string; label: string } => !!x);
  return (
    <CartProvider slug={org.slug}>
      <div className="min-h-screen bg-surface">
        <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-surface/80 backdrop-blur-xl print:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Link href={base} className="flex min-w-0 items-center gap-2.5 font-semibold tracking-tight">
              <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-brand-500 to-violet-600 text-sm text-white shadow-[0_4px_12px_-2px_rgba(61,99,242,0.5)]">{org.name.slice(0, 1)}</span>
              <span className="truncate">{org.name}</span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              {links.map((l) => <Link key={l.href} href={l.href} className="hidden rounded-lg px-3 py-2 text-slate-600 transition hover:bg-slate-100 hover:text-fg md:block">{l.label}</Link>)}
              <LangSwitch />
              <span className="hidden sm:inline-flex"><ThemeSwitch /></span>
              <CartButton slug={org.slug} />
            </nav>
          </div>
          <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 text-sm md:hidden">
            {links.map((l) => <Link key={l.href} href={l.href} className="shrink-0 rounded-full px-3 py-1 text-slate-600 ring-1 ring-slate-200">{l.label}</Link>)}
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
        <footer className="border-t border-slate-100 bg-slate-50/50 print:hidden">
          <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 text-sm sm:grid-cols-3">
            <div>
              <p className="font-semibold text-fg">{org.name}</p>
              {org.address && <p className="mt-2 text-slate-500">📍 {org.address}</p>}
              {org.phone && <p className="mt-1 text-slate-500">📞 <a href={`tel:${org.phone.replace(/\s/g, "")}`} className="hover:text-fg">{org.phone}</a></p>}
              {org.email && <p className="mt-1 text-slate-500">✉️ <a href={`mailto:${org.email}`} className="hover:text-fg">{org.email}</a></p>}
            </div>
            <div>
              <p className="font-semibold text-fg">{t("Мэдээлэл")}</p>
              {roomTypes.length > 0 && <p className="mt-2 text-slate-500">{t("Ирэх цаг")}: {org.checkInTime} · {t("Гарах цаг")}: {org.checkOutTime}</p>}
              <p className="mt-1"><Link href={`${base}/order`} className="text-slate-500 hover:text-fg">{t("Захиалга шалгах")}</Link></p>
              <p className="mt-1"><Link href="/terms" className="text-slate-500 hover:text-fg">{t("Үйлчилгээний нөхцөл")}</Link> · <Link href="/privacy" className="text-slate-500 hover:text-fg">{t("Нууцлал")}</Link></p>
            </div>
            <div className="sm:text-right">
              <p className="flex items-center gap-2 text-slate-500 sm:justify-end">{t("Төлбөр")} <span className="rounded bg-[#00a0e3] px-1.5 py-0.5 text-[10px] font-bold text-white">QPay</span></p>
              <p className="mt-2 text-slate-400">© {new Date().getFullYear()} {org.name} · <Link href="/" className="hover:text-fg">Digital Business</Link></p>
            </div>
          </div>
        </footer>
      </div>
    </CartProvider>
  );
}
