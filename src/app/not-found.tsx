import Link from "next/link";
import { Logo } from "@/components/ui";
import { getT } from "@/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="grid min-h-screen place-items-center bg-surface px-6">
      <div className="animate-fade-up text-center">
        <div className="flex justify-center"><Logo /></div>
        <p className="mt-10 text-8xl font-semibold tracking-tighter text-gradient">404</p>
        <h1 className="mt-4 text-xl font-semibold">{t("Хуудас олдсонгүй")}</h1>
        <p className="mt-1 text-slate-500">{t("Таны хайсан хуудас байхгүй эсвэл зөөгдсөн байна.")}</p>
        <Link href="/" className="btn-primary mt-8">{t("Нүүр хуудас руу")}</Link>
      </div>
    </div>
  );
}
