import Link from "next/link";
import { getT } from "@/i18n/server";
import { LoginForm } from "./form";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Нэвтрэх") };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const t = await getT();
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("Тавтай морил")}</h1>
      <p className="mt-2 text-sm text-slate-500">
        {t("Бүртгэлгүй юу?")} <Link href="/signup" className="font-medium text-brand-600 hover:underline">{t("Үнэгүй бүртгүүлэх")}</Link>
      </p>
      <LoginForm next={typeof next === "string" ? next : ""} />
    </>
  );
}
