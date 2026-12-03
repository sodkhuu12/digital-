import { getT } from "@/i18n/server";
import { getShop } from "@/lib/server/shop";
import { TourList } from "./tour-list";

export default async function ShopPage({ params }: PageProps<"/shop/[slug]">) {
  const { slug } = await params;
  const { org, tours } = await getShop(slug);
  const t = await getT();
  return (
    <>
      <section className="relative mb-12 overflow-hidden rounded-[28px] bg-ink px-8 py-14 text-white sm:px-12">
        <div className="absolute inset-0 animate-gradient bg-[linear-gradient(120deg,#2236c4,#6d28d9,#0e7490,#2236c4)] bg-[length:300%_300%] opacity-90" />
        <div className="bg-grid absolute inset-0 opacity-20 [mask-image:radial-gradient(60%_80%_at_30%_50%,black,transparent)]" />
        <div className="absolute -right-10 -top-10 animate-float text-[160px] leading-none opacity-20">🏔️</div>
        <div className="relative max-w-xl">
          <p className="animate-fade-up text-sm font-medium text-white/70">{org.name}</p>
          <h1 className="mt-2 animate-fade-up text-4xl font-semibold leading-tight tracking-tight [animation-delay:80ms] sm:text-5xl">{t("Монголыг нээ — аяллаа онлайнаар захиал")}</h1>
          <p className="mt-4 animate-fade-up text-white/75 [animation-delay:160ms]">{t("Огноо, хүний тоогоо сонгоод QPay-ээр шууд төлнө. Баталгаажуулалт и-мэйлээр ирнэ.")}</p>
          <div className="mt-6 flex animate-fade-up flex-wrap gap-2 text-xs [animation-delay:240ms]">
            {[t("Шууд баталгаажна"), t("Бүх банкны апп"), t("{n} аялал", { n: tours.length })].map((s) => <span key={s} className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/20 backdrop-blur">✓ {s}</span>)}
          </div>
        </div>
      </section>
      <TourList slug={org.slug} tours={tours} />
    </>
  );
}
