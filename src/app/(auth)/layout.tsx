import Link from "next/link";
import { redirect } from "next/navigation";
import { LangSwitch, ThemeSwitch } from "@/components/prefs";
import { Logo } from "@/components/ui";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/server/auth";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/admin");
  const t = await getT();
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-8 sm:px-14">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="w-fit"><Logo /></Link>
          <div className="flex items-center gap-2">
            <LangSwitch />
            <ThemeSwitch />
          </div>
        </div>
        <div className="flex flex-1 items-center">
          <div className="w-full max-w-sm animate-fade-up py-12">{children}</div>
        </div>
        <p className="text-xs text-slate-400">© 2026 {t("Digital Business")}</p>
      </div>
      <div className="relative m-3 hidden overflow-hidden rounded-[28px] bg-ink lg:block">
        <div className="absolute inset-0 animate-gradient bg-[linear-gradient(130deg,#050d24,#0a2470,#1450d0,#050d24)] bg-[length:300%_300%] opacity-90" />
        <div className="bg-grid absolute inset-0 opacity-25 [mask-image:radial-gradient(70%_70%_at_50%_40%,black,transparent)]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="animate-blur-in"><Logo variant="stacked" dark /></div>
          <div className="ml-auto w-72 animate-float rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-[#00a0e3] text-[10px] font-bold">QPay</span>
              <div className="text-sm"><p className="font-semibold">{t("Төлбөр баталгаажлаа")}</p><p className="text-white/70">{t("Говийн их аялал · 2 хүн")}</p></div>
            </div>
          </div>
          <div className="w-64 animate-float rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-md [animation-delay:-3s]">
            <p className="text-xs text-white/70">{t("Өнөөдрийн дүүргэлт")}</p>
            <p className="mt-1 text-3xl font-semibold">82%</p>
            <div className="mt-3 h-1.5 rounded-full bg-white/20"><div className="h-1.5 w-[82%] rounded-full bg-surface" /></div>
          </div>
          <div>
            <h2 className="max-w-md text-4xl font-semibold leading-tight tracking-tight">{t("Буудал, касс, онлайн дэлгүүрээ нэг дороос.")}</h2>
            <p className="mt-4 max-w-md text-white/75">{t("Эзэмшигч, админ, ажилтан тус бүр өөрийн эрхээр нэвтэрч, QPay-ээр төлбөрөө шууд хүлээж авна.")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
