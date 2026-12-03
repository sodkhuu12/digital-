"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import { can, roleLabel, type Permission, type Role } from "@/lib/permissions";
import { icons, type IconName } from "./icons";
import { LangSwitch, ThemeSwitch, useT } from "./prefs";
import { Logo } from "./ui";

const groups: { title: string; links: { href: string; label: string; icon: IconName; perm: Permission }[] }[] = [
  {
    title: "Үйл ажиллагаа",
    links: [
      { href: "/admin", label: "Хянах самбар", icon: "dashboard", perm: "dashboard.view" },
      { href: "/admin/front-desk", label: "Front Desk", icon: "desk", perm: "bookings.manage" },
      { href: "/admin/calendar", label: "Календарь", icon: "calendar", perm: "bookings.manage" },
      { href: "/admin/bookings", label: "Захиалга", icon: "box", perm: "bookings.manage" },
      { href: "/admin/housekeeping", label: "Цэвэрлэгээ", icon: "broom", perm: "housekeeping.manage" },
      { href: "/admin/maintenance", label: "Засвар", icon: "wrench", perm: "maintenance.manage" },
    ],
  },
  {
    title: "Борлуулалт",
    links: [
      { href: "/admin/pos", label: "Ресторан / POS", icon: "pos", perm: "pos.use" },
      { href: "/admin/billing", label: "Нэхэмжлэх, төлбөр", icon: "wallet", perm: "folio.manage" },
      { href: "/admin/sales", label: "Борлуулалт", icon: "chart", perm: "sales.view" },
      { href: "/admin/reports", label: "Тайлан", icon: "report", perm: "reports.view" },
    ],
  },
  {
    title: "Удирдлага",
    links: [
      { href: "/admin/rooms", label: "Өрөө / Гэр", icon: "bed", perm: "rooms.manage" },
      { href: "/admin/guests", label: "Зочид (CRM)", icon: "guest", perm: "guests.manage" },
      { href: "/admin/rates", label: "Үнэ, багц", icon: "tag", perm: "rates.manage" },
      { href: "/admin/inventory", label: "Агуулах", icon: "stock", perm: "inventory.use" },
      { href: "/admin/catalog", label: "Аялал, бараа", icon: "store", perm: "catalog.manage" },
      { href: "/admin/team", label: "Баг, эрх", icon: "users", perm: "team.view" },
      { href: "/admin/settings", label: "Тохиргоо", icon: "settings", perm: "dashboard.view" },
    ],
  },
];

type Props = { role: Role; name: string; email: string; orgName: string; plan: string; slug: string };

function NavLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const path = usePathname();
  const t = useT();
  return (
    <nav className="space-y-6">
      {groups.map((g) => {
        const links = g.links.filter((l) => can(role, l.perm));
        if (!links.length) return null;
        return (
          <div key={g.title}>
            <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-slate-500">{t(g.title)}</p>
            <div className="space-y-0.5">
              {links.map((l) => {
                const active = l.href === "/admin" ? path === "/admin" : path === l.href || path.startsWith(`${l.href}/`);
                const Icon = icons[l.icon];
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={onNavigate}
                    className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition duration-200 ${
                      active ? "bg-surface/[0.08] text-white" : "text-slate-400 hover:bg-surface/[0.04] hover:text-white"
                    }`}
                  >
                    {active && <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 animate-scale-in rounded-r-full bg-brand-400" />}
                    <Icon className={`size-[18px] transition ${active ? "text-brand-300" : "group-hover:scale-110"}`} />
                    {t(l.label)}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

const roleColor: Record<Role, string> = { owner: "bg-amber-400/15 text-amber-300 ring-amber-400/30", admin: "bg-brand-400/15 text-brand-300 ring-brand-400/30", member: "bg-slate-400/15 text-slate-300 ring-slate-400/30" };

function UserMenu({ name, email, role, orgName, plan }: Omit<Props, "slug">) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", on);
    return () => document.removeEventListener("mousedown", on);
  }, []);
  const initials = name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  const Out = icons.logout;
  return (
    <div className="relative" ref={ref}>
      {open && (
        <div className="absolute bottom-full left-0 right-0 mb-2 animate-scale-in rounded-2xl bg-[#1c2438] p-1.5 text-sm shadow-2xl ring-1 ring-white/10">
          <p className="truncate px-3 py-2 text-xs text-slate-400">{email}</p>
          <Link href="/admin/settings" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2 text-white/85 hover:bg-white/5">{t("Миний тохиргоо")}</Link>
          <form action={logout}>
            <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-rose-300 hover:bg-white/5"><Out className="size-4" /> {t("Гарах")}</button>
          </form>
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition hover:bg-surface/[0.05]" aria-expanded={open}>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-violet-500 text-sm font-semibold text-white">{initials}</span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="truncate font-medium text-white">{name}</p>
          <p className="truncate text-xs text-slate-400">{orgName} · {plan}</p>
        </div>
        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${roleColor[role]}`}>{t(roleLabel[role])}</span>
      </button>
    </div>
  );
}

function SidebarBody(props: Props & { onNavigate?: () => void }) {
  const Store = icons.store;
  const t = useT();
  return (
    <div className="flex h-full flex-col">
      <Link href="/admin" className="mb-8 block px-3 pt-1"><Logo dark /></Link>
      <div className="flex-1 overflow-y-auto"><NavLinks role={props.role} onNavigate={props.onNavigate} /></div>
      <div className="mt-4 space-y-2 border-t border-white/[0.06] pt-4">
        <Link href={`/shop/${props.slug}`} target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-400 transition hover:bg-surface/[0.04] hover:text-white">
          <Store className="size-[18px]" /> {t("Онлайн дэлгүүр")} <span className="ml-auto text-xs">↗</span>
        </Link>
        <div className="flex items-center justify-between gap-2 px-1">
          <LangSwitch tone="dark" />
          <ThemeSwitch tone="dark" />
        </div>
        <UserMenu {...props} />
      </div>
    </div>
  );
}

export function AdminSidebar(props: Props) {
  const [open, setOpen] = useState(false);
  const Menu = icons.menu;
  const t = useT();
  return (
    <>
      <aside className="scale-fixed sticky top-0 hidden h-screen w-[264px] shrink-0 bg-ink p-4 lg:block dark:border-r dark:border-white/5 dark:bg-[#070a14]">
        <SidebarBody {...props} />
      </aside>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-surface/85 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeSwitch />
          <button onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-xl hover:bg-slate-100" aria-label={t("Цэс нээх")}><Menu className="size-5" /></button>
        </div>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-ink/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="scale-fixed absolute inset-y-0 left-0 w-[280px] animate-drawer bg-ink p-4 dark:bg-[#070a14]">
            <SidebarBody {...props} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
