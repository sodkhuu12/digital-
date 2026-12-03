import Link from "next/link";
import { Logo } from "@/components/ui";
import { getT } from "@/i18n/server";
import { db } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export default async function ShopsDirectory() {
  const t = await getT();
  const orgs = await db.organization.findMany({ include: { _count: { select: { tours: { where: { active: true } } } } }, orderBy: { name: "asc" } });
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <Link href="/"><Logo /></Link>
      <h1 className="mt-10 text-3xl font-bold tracking-tight">{t("Дэлгүүрүүд")}</h1>
      <p className="mt-2 text-slate-600">{t("Digital Business дээр ажилладаг аяллын компаниуд")}</p>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        {orgs.map((o) => (
          <li key={o.id}>
            <Link href={`/shop/${o.slug}`} className="card block p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <p className="font-semibold">{o.name}</p>
              <p className="text-sm text-slate-500">/shop/{o.slug} · {t("{n} аялал", { n: o._count.tours })}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
