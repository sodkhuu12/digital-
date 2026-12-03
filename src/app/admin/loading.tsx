import { getT } from "@/i18n/server";

export default async function Loading() {
  const t = await getT();
  return (
    <div aria-busy="true" aria-label={t("Ачаалж байна")}>
      <div className="skeleton mb-2 h-4 w-24" />
      <div className="skeleton mb-8 h-8 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-32" />)}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="skeleton h-72 xl:col-span-2" />
        <div className="skeleton h-72" />
      </div>
    </div>
  );
}
