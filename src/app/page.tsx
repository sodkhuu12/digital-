import Link from "next/link";
import { Reveal } from "@/components/motion";
import { SiteHeader } from "@/components/site-header";
import { Logo } from "@/components/ui";
import { getT } from "@/i18n/server";
import { fmt, plans } from "@/lib/data";

const modules = [
  { icon: "📅", title: "PMS — Буудлын удирдлага", text: "Захиалга, буудаллах/гарах, өрөөний төлөв, давхар захиалгаас хамгаалалт, зочны тооцоо (folio).", span: "lg:col-span-2", tint: "from-brand-500/10" },
  { icon: "🧾", title: "POS касс", text: "Ресторан, бэлэг дурсгал, үйлчилгээ. Бэлэн, карт, QPay, өрөөнд бичих.", span: "", tint: "from-emerald-500/10" },
  { icon: "📱", title: "QPay төлбөр", text: "Бүх банкны апп-аар QR уншуулж төлнө. Төлбөр орж ирмэгц автоматаар баталгаажна.", span: "", tint: "from-sky-500/10" },
  { icon: "🛍️", title: "Онлайн дэлгүүр", text: "Аяллын багцаа өөрийн хаягаар зарж, захиалга шууд PMS-д орно. Суудлын тоо автоматаар хянагдана.", span: "lg:col-span-2", tint: "from-violet-500/10" },
  { icon: "👥", title: "Баг, эрхийн удирдлага", text: "Эзэмшигч, админ, ажилтан — хүн бүр зөвхөн өөрт хэрэгтэйгээ харна.", span: "", tint: "from-amber-500/10" },
  { icon: "📊", title: "Тайлан", text: "Орлого суваг тус бүрээр, дүүргэлт, буцаалт, CSV экспорт, үйлдлийн түүх.", span: "", tint: "from-rose-500/10" },
];

const steps = [
  { n: "01", t: "Бүртгүүлнэ", d: "Байгууллагаа үүсгээд өрөө, аялал, POS бараагаа оруулна." },
  { n: "02", t: "QPay холбоно", d: "QPay мерчантын мэдээллээ оруулахад онлайн болон кассын төлбөр шууд ажиллана." },
  { n: "03", t: "Багаа урина", d: "Ресепшн, кассчин, менежерүүдээ тохирох эрхээр нэмнэ." },
];

const faqs = [
  { q: "QPay-ээс гадна ямар төлбөр авч болох вэ?", a: "POS касс дээр бэлэн мөнгө, картын терминал, QPay болон зочны өрөөнд бичих боломжтой. Онлайн дэлгүүр QPay-ээр ажиллана." },
  { q: "Олон салбартай бол яах вэ?", a: "Өрөөг байршил/салбараар бүлэглэнэ. Enterprise багцад олон байгууллагыг нэг бүртгэлээр удирдана." },
  { q: "Өгөгдөл маань аюулгүй юу?", a: "Нууц үгийг bcrypt-ээр шифрлэж, нэвтрэлтийг серверт хянадаг. Эрх бүрийг серверт шалгаж, бүх өөрчлөлтийг үйлдлийн түүхэнд бүртгэдэг." },
  { q: "Туршилтын хугацаа дуусахад юу болох вэ?", a: "14 хоногийн дараа багцаа сонгоно. Өгөгдөл тань хэвээр хадгалагдана." },
];

export default async function Home() {
  const t = await getT();
  return (
    <div className="overflow-x-clip bg-surface">
      <SiteHeader />

      {/* HERO */}
      <section className="relative isolate">
        <div className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(70%_60%_at_50%_0%,black,transparent)]" />
        <div className="absolute left-1/2 top-[-12rem] -z-10 h-[36rem] w-[64rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(61,99,242,0.22),transparent)]" />
        <div className="absolute right-[8%] top-40 -z-10 size-72 animate-float rounded-full bg-violet-300/30 blur-3xl" />
        <div className="absolute left-[6%] top-72 -z-10 size-64 animate-float rounded-full bg-sky-300/30 blur-3xl [animation-delay:-3s]" />

        <div className="mx-auto max-w-6xl px-6 pb-10 pt-20 text-center sm:pt-28">
          <Link href="#qpay" className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-slate-200 bg-surface/80 py-1 pl-1 pr-3 text-xs font-medium text-slate-600 shadow-sm backdrop-blur transition hover:border-slate-300">
            <span className="rounded-full bg-[#00a0e3] px-2 py-0.5 text-[10px] font-bold text-white">QPay</span>
            {t("QPay төлбөр бүрэн холбогдсон →")}
          </Link>
          <h1 className="mx-auto mt-7 max-w-4xl animate-fade-up text-[42px] font-semibold leading-[1.05] tracking-[-0.035em] text-fg [animation-delay:80ms] sm:text-7xl">
            {t("Аялал жуулчлалын бизнесээ")} <span className="text-gradient">{t("нэг дороос")}</span> {t("удирд")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl animate-fade-up text-lg leading-relaxed text-slate-600 [animation-delay:160ms]">
            {t("Зочид буудал, гэр бааз, аяллын компанид зориулсан PMS, POS касс, онлайн дэлгүүр, QPay төлбөр — бүгд хоорондоо холбоотой.")}
          </p>
          <div className="mt-10 flex animate-fade-up flex-wrap justify-center gap-3 [animation-delay:240ms]">
            <Link href="/signup" className="btn-primary px-6 py-3.5 text-base">{t("14 хоног үнэгүй эхлэх")}</Link>
            <Link href="/login" className="btn-ghost px-6 py-3.5 text-base">{t("Нэвтрэх")}</Link>
          </div>
          <p className="mt-5 animate-fade-up text-xs text-slate-500 [animation-delay:300ms]">{t("Карт шаардахгүй · 2 минутад тохируулна · Монгол хэл дээр")}</p>
        </div>

        {/* Product preview */}
        <div className="relative mx-auto max-w-6xl px-6 pb-24">
          <div className="animate-fade-up [animation-delay:380ms]">
            <div className="relative rounded-[22px] bg-gradient-to-b from-slate-200 to-slate-100 p-2 shadow-[0_40px_100px_-30px_rgba(16,24,40,0.35)] ring-1 ring-slate-900/5">
              <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-slate-200">
                <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                  <span className="size-2.5 rounded-full bg-rose-400" /><span className="size-2.5 rounded-full bg-amber-400" /><span className="size-2.5 rounded-full bg-emerald-400" />
                  <span className="mx-auto rounded-md bg-surface px-3 py-0.5 text-[11px] text-slate-400 ring-1 ring-slate-200">app.digitalbusiness.mn/admin</span>
                </div>
                <div className="grid grid-cols-[170px_1fr] text-left max-md:grid-cols-1">
                  <div className="space-y-1 bg-ink p-3 max-md:hidden">
                    <div className="mb-3 px-1"><Logo dark /></div>
                    {["Хянах самбар", "Захиалга", "Өрөө / Гэр", "POS касс", "Борлуулалт", "Баг, эрх"].map((l, i) => (
                      <div key={l} className={`rounded-lg px-2.5 py-1.5 text-[11px] ${i === 0 ? "bg-white/10 text-white" : "text-slate-400"}`}>{t(l)}</div>
                    ))}
                  </div>
                  <div className="p-5">
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                      {[["Дүүргэлт", "78%"], ["Өнөөдөр ирэх", "12"], ["Орлого (7 хоног)", t("18.4сая₮")], ["QPay гүйлгээ", "146"]].map(([k, v]) => (
                        <div key={k} className="rounded-xl border border-slate-100 p-3">
                          <p className="text-[10px] text-slate-500">{t(k)}</p>
                          <p className="mt-1 text-lg font-semibold">{v}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 grid gap-3 md:grid-cols-[1.6fr_1fr]">
                      <div className="rounded-xl border border-slate-100 p-3">
                        <p className="text-[11px] font-medium">{t("Орлого")}</p>
                        <div className="mt-3 flex h-28 items-end gap-2">
                          {[42, 58, 50, 72, 64, 88, 96].map((h, i) => (
                            <div key={i} className="flex-1 origin-bottom animate-grow rounded-t-md bg-gradient-to-t from-brand-600 to-brand-400" style={{ height: `${h}%`, animationDelay: `${600 + i * 70}ms` }} />
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2 rounded-xl border border-slate-100 p-3">
                        <p className="text-[11px] font-medium">{t("Сүүлийн захиалга")}</p>
                        {[["Сараа Б.", "Өрөө 201", "bg-emerald-500"], ["Kenji T.", "Говийн аялал", "bg-brand-500"], ["Anna K.", "Гэр Г-3", "bg-amber-500"]].map(([n, r, c]) => (
                          <div key={n} className="flex items-center gap-2 text-[11px]">
                            <span className={`size-1.5 rounded-full ${c}`} /><span className="font-medium">{n}</span><span className="ml-auto text-slate-400">{t(r)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* floating notifications */}
          <div className="absolute -left-2 top-24 hidden animate-float lg:block">
            <div className="flex animate-slide-in items-center gap-3 rounded-2xl bg-surface p-3 pr-5 shadow-xl ring-1 ring-slate-200 [animation-delay:1200ms]">
              <span className="grid size-9 place-items-center rounded-xl bg-[#00a0e3] text-[10px] font-bold text-white">QPay</span>
              <div className="text-left text-xs"><p className="font-semibold">{t("Төлбөр орлоо")}</p><p className="text-emerald-600">+{fmt(420000)}</p></div>
            </div>
          </div>
          <div className="absolute -right-2 bottom-36 hidden animate-float lg:block [animation-delay:-2s]">
            <div className="flex animate-slide-in items-center gap-3 rounded-2xl bg-surface p-3 pr-5 shadow-xl ring-1 ring-slate-200 [animation-delay:1500ms]">
              <span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-lg">🛎️</span>
              <div className="text-left text-xs"><p className="font-semibold">{t("Өрөө 201")} · {t("Буудалласан")}</p><p className="text-slate-500">{t("Ресепшн")} · {t("саяхан")}</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* MODULES */}
      <section id="features" className="relative bg-slate-50/70 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-brand-600">{t("Боломжууд")}</p>
            <h2 className="mt-2 text-4xl font-semibold tracking-tight">{t("Хэрэгтэй бүх зүйл, хоорондоо холбоотой")}</h2>
            <p className="mt-4 text-slate-600">{t("Онлайнаар захиалсан аялал PMS-д шууд орж, POS-оор өрөөнд бичсэн зардал зочны тооцоонд нэмэгдэнэ.")}</p>
          </Reveal>
          <div className="mt-14 grid gap-4 lg:grid-cols-4">
            {modules.map((m, i) => (
              <Reveal key={m.title} delay={i * 60} className={m.span}>
                <div className={`card card-hover group relative h-full overflow-hidden bg-gradient-to-br ${m.tint} to-surface p-7`}>
                  <span className="grid size-12 place-items-center rounded-2xl bg-surface text-2xl shadow-sm ring-1 ring-slate-200 transition duration-500 group-hover:-rotate-6 group-hover:scale-110">{m.icon}</span>
                  <h3 className="mt-6 text-lg font-semibold tracking-tight">{t(m.title)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{t(m.text)}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* QPAY */}
      <section id="qpay" className="py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-2">
          <Reveal>
            <p className="text-sm font-semibold text-[#0089c4]">QPay</p>
            <h2 className="mt-2 text-4xl font-semibold tracking-tight">{t("Төлбөр орж ирмэгц захиалга баталгаажна")}</h2>
            <p className="mt-4 text-slate-600">{t("QPay Merchant API v2-той шууд холбогдсон. Онлайн дэлгүүр болон кассанд QR үүсгэж, банкны аль ч апп-аар төлүүлнэ.")}</p>
            <ul className="mt-8 space-y-4 text-sm">
              {[
                ["QR + банкны апп-ын шууд холбоос", "Утсан дээр банкны апп-аа сонгоод нэг товшилтоор төлнө."],
                ["Автомат баталгаажуулалт", "Callback ирэхэд /payment/check-ээр шалгаж, нэг л удаа бүртгэнэ."],
                ["Суудал түр барих", "Төлбөр хүлээж буй хугацаанд суудал хадгалагдаж, хугацаа дуусвал чөлөөлөгдөнө."],
              ].map(([title, d]) => (
                <li key={title} className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-[11px] text-emerald-700">✓</span>
                  <span><b className="font-semibold">{t(title)}</b><br /><span className="text-slate-600">{t(d)}</span></span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <div className="relative mx-auto w-full max-w-sm">
              <div className="absolute -inset-6 -z-10 rounded-[40px] bg-gradient-to-br from-[#00a0e3]/25 via-brand-500/15 to-violet-500/20 blur-2xl" />
              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{t("QPay-ээр төлөх")}</p>
                  <span className="rounded-full bg-[#00a0e3] px-2 py-0.5 text-[10px] font-bold text-white">QPay</span>
                </div>
                <div className="mx-auto mt-5 grid size-48 grid-cols-9 gap-[3px] rounded-xl bg-white p-3 ring-1 ring-slate-200">
                  {Array.from({ length: 81 }).map((_, i) => {
                    const corner = [0, 1, 2, 9, 11, 18, 19, 20, 6, 7, 8, 15, 17, 24, 25, 26, 54, 55, 56, 63, 65, 72, 73, 74].includes(i);
                    return <span key={i} className={`rounded-[2px] ${corner || (i * 37) % 7 < 3 ? "bg-ink" : "bg-transparent"}`} />;
                  })}
                </div>
                <p className="mt-5 text-center text-2xl font-semibold tabular-nums">{fmt(1850000)}</p>
                <div className="mt-3 flex items-center justify-center gap-2 text-sm text-slate-500">
                  <span className="relative flex size-2.5"><span className="absolute inset-0 animate-ping rounded-full bg-brand-400" /><span className="relative size-2.5 rounded-full bg-brand-500" /></span>
                  {t("Төлбөр хүлээж байна")}
                </div>
                <div className="mt-5 grid grid-cols-4 gap-2">
                  {["Хаан", "Голомт", "ХХБ", "Төрийн"].map((b) => <span key={b} className="rounded-lg bg-slate-50 py-2 text-center text-[10px] text-slate-600 ring-1 ring-slate-200">{t(b)}</span>)}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* STEPS */}
      <section className="bg-[#0b1020] py-24 text-white dark:bg-[#070a14]">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal className="max-w-xl">
            <p className="text-sm font-semibold text-brand-300">{t("Эхлэх")}</p>
            <h2 className="mt-2 text-4xl font-semibold tracking-tight">{t("Гурван алхамд ажиллаж эхэлнэ")}</h2>
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 100}>
                <div className="group h-full rounded-2xl bg-white/[0.04] p-7 ring-1 ring-white/10 transition hover:bg-white/[0.07]">
                  <p className="font-mono text-sm text-brand-300">{s.n}</p>
                  <h3 className="mt-6 text-xl font-semibold">{t(s.t)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{t(s.d)}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-24">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal className="text-center">
            <p className="text-sm font-semibold text-brand-600">{t("Үнэ")}</p>
            <h2 className="mt-2 text-4xl font-semibold tracking-tight">{t("Энгийн, ил тод үнэ")}</h2>
            <p className="mt-3 text-slate-600">{t("14 хоног үнэгүй. Хүссэн үедээ багцаа солино.")}</p>
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {plans.map((p, i) => (
              <Reveal key={p.name} delay={i * 80}>
                <div className={`relative flex h-full flex-col rounded-3xl p-8 transition duration-300 hover:-translate-y-1 ${p.highlight ? "bg-ink text-white shadow-[0_30px_80px_-30px_rgba(42,70,227,0.6)]" : "card"}`}>
                  {p.highlight && <span className="absolute -top-3 left-8 rounded-full bg-gradient-to-r from-brand-500 to-violet-500 px-3 py-1 text-xs font-semibold text-white">{t("Хамгийн их сонгогддог")}</span>}
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  <p className={`text-sm ${p.highlight ? "text-slate-400" : "text-slate-500"}`}>{t(p.desc)}</p>
                  <p className="mt-6 text-4xl font-semibold tracking-tight">
                    {p.price ? fmt(p.price) : t("Тохиролцоно")}
                    {p.price > 0 && <span className={`text-base font-normal ${p.highlight ? "text-slate-400" : "text-slate-500"}`}> {t("/сар")}</span>}
                  </p>
                  <ul className="mt-7 flex-1 space-y-3 text-sm">
                    {p.features.map((f) => <li key={f} className="flex gap-2.5"><span className={p.highlight ? "text-brand-300" : "text-emerald-600"}>✓</span>{t(f)}</li>)}
                  </ul>
                  <Link href="/signup" className={`mt-8 ${p.highlight ? "btn bg-white text-[#0b1020] hover:bg-slate-100" : "btn-ghost"}`}>{p.price ? t("Үнэгүй турших") : t("Холбогдох")}</Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-slate-50/70 py-24">
        <div className="mx-auto max-w-3xl px-6">
          <Reveal className="text-center"><h2 className="text-4xl font-semibold tracking-tight">{t("Түгээмэл асуулт")}</h2></Reveal>
          <div className="mt-12 space-y-3">
            {faqs.map((f, i) => (
              <Reveal key={f.q} delay={i * 50}>
                <details className="card group p-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {t(f.q)}
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 transition duration-300 group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 animate-fade-in text-sm leading-relaxed text-slate-600">{t(f.a)}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-24">
        <Reveal className="mx-auto max-w-5xl">
          <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-brand-600 via-brand-700 to-violet-700 px-8 py-16 text-center text-white">
            <div className="bg-grid absolute inset-0 opacity-20 [mask-image:radial-gradient(60%_60%_at_50%_50%,black,transparent)]" />
            <div className="absolute -right-20 -top-20 size-72 animate-float rounded-full bg-white/10 blur-2xl" />
            <h2 className="relative text-4xl font-semibold tracking-tight">{t("Өнөөдөр эхэлцгээе")}</h2>
            <p className="relative mx-auto mt-3 max-w-lg text-brand-100">{t("Байгууллагаа бүртгүүлж, 14 хоног бүх боломжийг үнэгүй ашиглаарай.")}</p>
            <Link href="/signup" className="btn relative mt-8 bg-white px-7 py-3.5 text-base text-[#0b1020] hover:bg-white/90">{t("Үнэгүй бүртгүүлэх →")}</Link>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-slate-100 py-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-sm text-slate-500">
          <Logo />
          <nav className="flex gap-6">
            <a href="#features" className="hover:text-fg">{t("Боломжууд")}</a>
            <a href="#pricing" className="hover:text-fg">{t("Үнэ")}</a>
            <Link href="/shop" className="hover:text-fg">{t("Дэлгүүрүүд")}</Link>
            <Link href="/terms" className="hover:text-fg">{t("Үйлчилгээний нөхцөл")}</Link>
            <Link href="/privacy" className="hover:text-fg">{t("Нууцлал")}</Link>
          </nav>
          <p>© 2026 {t("Digital Business")}</p>
        </div>
      </footer>
    </div>
  );
}
