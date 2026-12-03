import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getT } from "@/i18n/server";
import { dashboardWindow, fmt } from "@/lib/data";
import { getShop } from "@/lib/server/shop";
import { siteUrl } from "@/lib/site";
import { AddToCart } from "./add-to-cart";

export async function generateMetadata({ params }: PageProps<"/shop/[slug]/tour/[tour]">): Promise<Metadata> {
  const { slug, tour } = await params;
  const { tours } = await getShop(slug);
  const t = tours.find((x) => x.slug === tour);
  if (!t) return {};
  const description = t.description.slice(0, 160);
  return {
    title: t.title,
    description,
    alternates: { canonical: `/shop/${slug}/tour/${t.slug}` },
    openGraph: { title: t.title, description, type: "website", url: `/shop/${slug}/tour/${t.slug}` },
  };
}

export default async function TourPage({ params }: PageProps<"/shop/[slug]/tour/[tour]">) {
  const { slug, tour } = await params;
  const { org, tours } = await getShop(slug);
  const t = tours.find((x) => x.slug === tour);
  if (!t) notFound();
  const tr = await getT();
  const { today } = dashboardWindow();
  const related = tours.filter((x) => x.id !== t.id).sort((a, b) => Number(b.category === t.category) - Number(a.category === t.category)).slice(0, 3);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: t.title,
    description: t.description,
    touristType: tr(t.category),
    provider: { "@type": "Organization", name: org.name },
    offers: { "@type": "Offer", price: t.price, priceCurrency: "MNT", availability: "https://schema.org/InStock", url: `${siteUrl()}/shop/${slug}/tour/${t.slug}` },
  };
  const facts = [
    { i: "📍", k: tr("Байршил"), v: t.location },
    { i: "🗓", k: tr("Хугацаа"), v: tr("{n} өдөр", { n: t.days }) },
    { i: "👥", k: tr("Бүлгийн хэмжээ"), v: tr("{n} хүртэл", { n: t.seats }) },
    { i: "★", k: tr("Үнэлгээ"), v: t.rating.toFixed(1) },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="text-sm text-slate-500"><Link href={`/shop/${org.slug}`} className="hover:text-fg">{org.name}</Link> / <Link href={`/shop/${org.slug}#tours`} className="hover:text-fg">{tr("Аяллууд")}</Link> / <span className="text-fg">{t.title}</span></nav>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="animate-fade-up">
          <div className={`relative grid h-72 place-items-center overflow-hidden rounded-3xl bg-gradient-to-br sm:h-80 ${t.gradient}`}>
            <span className="animate-float text-9xl drop-shadow-lg">{t.emoji}</span>
            <span className="absolute left-4 top-4 rounded-full bg-surface/90 px-3 py-1 text-xs font-medium text-fg">{tr(t.category)}</span>
          </div>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map((f) => <div key={f.k} className="rounded-2xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{f.i} {f.k}</p><p className="mt-0.5 font-semibold">{f.v}</p></div>)}
          </div>
          <h2 className="mt-8 text-lg font-semibold">{tr("Аяллын тухай")}</h2>
          <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-600">{t.description}</p>
          {t.includes.length > 0 && (
            <>
              <h2 className="mt-8 text-lg font-semibold">{tr("Үнэд багтсан")}</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {t.includes.map((i) => <li key={i} className="flex gap-2 rounded-xl bg-emerald-50/60 p-3 text-sm ring-1 ring-emerald-100"><span className="text-emerald-600">✓</span>{i}</li>)}
              </ul>
            </>
          )}
          <div className="mt-8 rounded-2xl bg-slate-50 p-5 text-sm text-slate-600">
            <p className="font-semibold text-fg">{tr("Захиалгын нөхцөл")}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>{tr("QPay-ээр төлсний дараа захиалга шууд баталгаажна.")}</li>
              <li>{tr("Төлбөр хийгээгүй захиалга 20 минутын дараа автоматаар цуцлагдана.")}</li>
              <li>{tr("Өөрчлөлт, цуцлалтын талаар бидэнтэй холбогдоно уу.")}{org.phone && ` ☎ ${org.phone}`}</li>
            </ul>
          </div>
        </div>
        <aside className="card h-fit animate-fade-up p-6 [animation-delay:100ms] lg:sticky lg:top-24">
          <p className="text-3xl font-semibold text-brand-700">{fmt(t.price)}<span className="text-sm font-normal text-slate-500"> {tr("/хүн")}</span></p>
          <p className="mt-1 text-sm text-slate-500">{tr("Нэг аялалд {n} хүртэл суудал", { n: t.seats })}</p>
          <AddToCart slug={org.slug} tourId={t.id} price={t.price} seats={t.seats} today={today} />
        </aside>
      </div>
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 text-xl font-semibold">{tr("Танд таалагдаж магадгүй")}</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            {related.map((x) => (
              <Link key={x.id} href={`/shop/${org.slug}/tour/${x.slug}`} className="card card-hover group overflow-hidden">
                <div className={`grid h-28 place-items-center bg-gradient-to-br ${x.gradient}`}><span className="text-5xl transition group-hover:scale-110">{x.emoji}</span></div>
                <div className="p-4"><p className="font-semibold">{x.title}</p><p className="mt-1 text-sm text-brand-700">{fmt(x.price)} <span className="text-slate-500">{tr("/хүн")}</span></p></div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
