import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/server/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/server/db";

const csv = (rows: (string | number)[][]) => "﻿" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");

/** Сарын захиалга, төлбөр, зардлыг CSV-ээр татах (Excel-д нээгдэнэ) */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !can(user.role, "reports.view")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const m = req.nextUrl.searchParams.get("m") ?? "";
  if (!/^\d{4}-\d{2}$/.test(m)) return NextResponse.json({ error: "bad month" }, { status: 400 });
  const [y, mo] = m.split("-").map(Number);
  const next = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 7);
  const orgId = user.org.id;
  const [bookings, expenses] = await Promise.all([
    db.booking.findMany({ where: { orgId, checkIn: { gte: `${m}-01`, lt: `${next}-01` } }, include: { room: true, tour: true }, orderBy: { checkIn: "asc" } }),
    db.expense.findMany({ where: { orgId, date: { gte: `${m}-01`, lt: `${next}-01` } }, orderBy: { date: "asc" } }),
  ]);
  const rows: (string | number)[][] = [
    ["Төрөл", "Дугаар", "Огноо", "Нэр/Тайлбар", "Өрөө/Ангилал", "Суваг", "Төлөв", "Дүн", "Төлсөн"],
    ...bookings.map((b) => ["Захиалга", `BK-${b.number}`, `${b.checkIn} → ${b.checkOut}`, b.guest, b.room?.number ?? b.tour?.title ?? "", b.source, b.status, b.total, b.paid]),
    ...expenses.map((e) => ["Зардал", "", e.date, e.description, e.category, "", "", -e.amount, ""]),
  ];
  return new NextResponse(csv(rows), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="report-${m}.csv"` },
  });
}
