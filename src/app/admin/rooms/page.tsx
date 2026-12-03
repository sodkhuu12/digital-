import { getT } from "@/i18n/server";
import { can } from "@/lib/permissions";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { RoomsClient } from "./client";

export default async function RoomsPage() {
  const user = await requireUser("rooms.manage");
  const t = await getT();
  const rooms = await db.room.findMany({
    where: { orgId: user.org.id },
    orderBy: [{ property: "asc" }, { number: "asc" }],
    include: { bookings: { where: { status: { in: ["Баталгаажсан", "Буудалласан"] } }, orderBy: { checkIn: "asc" }, take: 1 } },
  });
  return (
    <RoomsClient
      canEdit={can(user.role, "rooms.edit")}
      rooms={rooms.map((r) => ({
        id: r.id, number: r.number, type: r.type, property: r.property, price: r.price, capacity: r.capacity, status: r.status,
        guest: r.bookings[0] ? t("{guest} · {date} хүртэл", { guest: r.bookings[0].guest, date: r.bookings[0].checkOut }) : "",
      }))}
    />
  );
}
