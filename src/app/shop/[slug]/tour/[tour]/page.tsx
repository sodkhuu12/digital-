import Link from "next/link";
import { notFound } from "next/navigation";
import { getT } from "@/i18n/server";
import { fmt } from "@/lib/data";
import { getShop } from "@/lib/server/shop";
import { AddToCart } from "./add-to-cart";

export default async function TourPage({ params }: PageProps<"/shop/[slug]/tour/[tour]">) {
  const { slug, tour } = await params;
  const { org, tours } = await getShop(slug);
  const t = tours.find((x) => x.slug === tour);
  if (!t) notFound();
  const tr = await getT();
  return (
    <>
      <Link href={`/shop/${org.slug}`} className="text-sm text-slate-500 hover:text-fg">{tr("← Бүх аялал")}</Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <div className={`grid h-72 place-items-center rounded-3xl bg-gradient-to-br ${t.gradient}`}><span className="text-9xl drop-shadow-lg">{t.emoji}</span></div>
          <p className="mt-6 text-sm text-slate-500">📍 {t.location} · {tr("{n} өдөр", { n: t.days })} · ★ {t.rating.toFixed(1)} · {tr(t.category)}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{t.title}</h1>
          <p className="mt-4 leading-relaxed text-slate-600">{t.description}</p>
          {t.includes.length > 0 && (
            <>
              <h2 className="mt-8 font-semibold">{tr("Үнэд багтсан")}</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {t.includes.map((i) => <li key={i} className="flex gap-2 rounded-xl bg-slate-50 p-3 text-sm"><span className="text-emerald-600">✓</span>{i}</li>)}
              </ul>
            </>
          )}
        </div>
        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <p className="text-3xl font-bold text-brand-700">{fmt(t.price)}<span className="text-sm font-normal text-slate-500"> {tr("/хүн")}</span></p>
          <p className="mt-1 text-sm text-slate-500">{tr("Нэг аялалд {n} хүртэл суудал", { n: t.seats })}</p>
          <AddToCart slug={org.slug} tourId={t.id} price={t.price} seats={t.seats} />
        </aside>
      </div>
    </>
  );
}
