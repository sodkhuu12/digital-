import Link from "next/link";
import { getT } from "@/i18n/server";
import { dashboardWindow, fmt } from "@/lib/data";
import { getShop } from "@/lib/server/shop";
import { siteUrl } from "@/lib/site";
import { StaySearch } from "./stay-search";
import { TourList } from "./tour-list";

export default async function ShopPage({ params }: PageProps<"/shop/[slug]">) {
  const { slug } = await params;
  const { org, tours, roomTypes } = await getShop(slug);
  const t = await getT();
  const { today } = dashboardWindow();
  const minRoom = roomTypes[0]?.price;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": roomTypes.length ? "LodgingBusiness" : "TravelAgency",
    name: org.name,
    url: `${siteUrl()}/shop/${org.slug}`,
    ...(org.phone && { telephone: org.phone }),
    ...(org.email && { email: org.email }),
    ...(org.address && { address: org.address }),
    ...(roomTypes.length && { checkinTime: org.checkInTime, checkoutTime: org.checkOutTime, priceRange: `${fmt(minRoom)}+` }),
    paymentAccepted: "QPay",
  };
  const perks = [
    { i: "⚡", h: t("Шууд баталгаажна"), p: t("Төлбөр хиймэгц захиалга тань баталгаажна") },
    { i: "📱", h: t("Бүх банкны апп"), p: t("QPay-ээр Хаан, Голомт, ХХБ болон бусад банкаар") },
    { i: "💸", h: t("Шууд үнэ"), p: t("Зуучлалын шимтгэлгүй, албан ёсны хамгийн сайн үнэ") },
    { i: "🔎", h: t("Захиалгаа шалгах"), p: t("Дугаар, утсаараа хүссэн үедээ шалгана") },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="relative mb-14 overflow-hidden rounded-[28px] bg-ink px-6 pb-8 pt-14 text-white sm:px-12">
        <div className="absolute inset-0 animate-gradient bg-[linear-gradient(120deg,#1546d8,#6d28d9,#0e7490,#1546d8)] bg-[length:300%_300%] opacity-90" />
        <div className="bg-grid absolute inset-0 opacity-20 [mask-image:radial-gradient(60%_80%_at_30%_50%,black,transparent)]" />
        <div className="absolute -right-10 -top-10 animate-float text-[160px] leading-none opacity-20">🏔️</div>
        <div className="relative max-w-2xl">
          <p className="animate-fade-up text-sm font-medium text-white/70">{org.name}{org.address && ` · ${org.address}`}</p>
          <h1 className="mt-2 animate-fade-up text-4xl font-semibold leading-tight tracking-tight [animation-delay:80ms] sm:text-5xl">
            {roomTypes.length ? t("Амралтаа төлөвлө — өрөө, аяллаа онлайнаар захиал") : t("Монголыг нээ — аяллаа онлайнаар захиал")}
          </h1>
          <p className="mt-4 animate-fade-up text-white/75 [animation-delay:160ms]">{t("Огноогоо сонгоод QPay-ээр шууд төлнө. Захиалга тань тэр даруй баталгаажна.")}</p>
        </div>
        {roomTypes.length > 0 && (
          <div className="relative mt-8 animate-fade-up text-fg [animation-delay:240ms]">
            <StaySearch slug={org.slug} today={today} />
          </div>
        )}
        <div className="relative mt-6 flex animate-fade-up flex-wrap gap-2 text-xs [animation-delay:300ms]">
          {[roomTypes.length && t("{n} төрлийн өрөө", { n: roomTypes.length }), tours.length && t("{n} аялал", { n: tours.length }), t("QPay төлбөр")].filter(Boolean).map((s) => (
            <span key={String(s)} className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/20 backdrop-blur">✓ {s}</span>
          ))}
        </div>
      </section>

      {roomTypes.length > 0 && (
        <section className="mb-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">{t("Өрөө, байр")}</h2>
              <p className="mt-1 text-sm text-slate-500">{t("Үнэ нэг шөнийн, улирлаас хамаарч өөрчлөгдөж болно")}</p>
            </div>
            <Link href={`/shop/${org.slug}/stay`} className="text-sm font-medium text-brand-600 hover:underline">{t("Сул өрөө харах →")}</Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {roomTypes.map((r, i) => (
              <Link key={r.key} href={`/shop/${org.slug}/stay`} className="card card-hover group animate-fade-up overflow-hidden" style={{ animationDelay: `${i * 60}ms` }}>
                <div className={`relative grid h-36 place-items-center bg-gradient-to-br ${r.gradient}`}>
                  <span className="text-6xl drop-shadow-lg transition duration-500 group-hover:scale-110">{r.emoji}</span>
                  <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-medium text-fg">{r.property}</span>
                </div>
                <div className="flex items-end justify-between p-5">
                  <div>
                    <h3 className="font-semibold">{t(r.type)}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">👤 {t("{n} хүртэл зочин", { n: r.capacity })}</p>
                  </div>
                  <p className="text-right text-lg font-semibold text-brand-700">{fmt(r.price)}<span className="block text-xs font-normal text-slate-500">{t("/шөнө-өөс")}</span></p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {tours.length > 0 && (
        <section id="tours" className="mb-16 scroll-mt-24">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight">{t("Аялал, багц")}</h2>
          <TourList slug={org.slug} tours={tours} />
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {perks.map((p, i) => (
          <div key={p.h} className="card animate-fade-up p-5" style={{ animationDelay: `${i * 60}ms` }}>
            <p className="text-2xl">{p.i}</p>
            <p className="mt-2 font-semibold">{p.h}</p>
            <p className="mt-1 text-sm text-slate-500">{p.p}</p>
          </div>
        ))}
      </section>
    </>
  );
}
