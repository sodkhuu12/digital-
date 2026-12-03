import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { dashboardWindow } from "@/lib/data";
import { getShop } from "@/lib/server/shop";
import { StaySearch } from "../stay-search";
import { StayResults } from "./results";

export async function generateMetadata({ params }: PageProps<"/shop/[slug]/stay">): Promise<Metadata> {
  const { slug } = await params;
  const t = await getT();
  return { title: t("Өрөө захиалах"), alternates: { canonical: `/shop/${slug}/stay` } };
}

const valid = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

export default async function StayPage({ params, searchParams }: PageProps<"/shop/[slug]/stay">) {
  const { slug } = await params;
  const sp = await searchParams;
  const { org } = await getShop(slug);
  const t = await getT();
  const { today } = dashboardWindow();
  const checkIn = valid(sp.in) && String(sp.in) >= today ? String(sp.in) : "";
  const checkOut = valid(sp.out) && String(sp.out) > checkIn ? String(sp.out) : "";
  const guests = Math.min(50, Math.max(1, Number(sp.g) || 2));
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("Өрөө захиалах")}</h1>
      <p className="mt-1 text-sm text-slate-500">{t("Ирэх цаг")} {org.checkInTime} · {t("Гарах цаг")} {org.checkOutTime}</p>
      <div className="card mt-6 p-3">
        <StaySearch key={`${checkIn}${checkOut}${guests}`} slug={org.slug} today={today} compact initial={checkIn && checkOut ? { checkIn, checkOut, guests } : undefined} />
      </div>
      {checkIn && checkOut ? (
        <StayResults key={`${checkIn}${checkOut}${guests}`} slug={org.slug} checkIn={checkIn} checkOut={checkOut} guests={guests} />
      ) : (
        <p className="py-16 text-center text-slate-500">{t("Ирэх, гарах огноогоо сонгоод сул өрөө хайна уу.")}</p>
      )}
    </>
  );
}
