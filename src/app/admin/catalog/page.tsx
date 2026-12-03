import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { CatalogClient } from "./client";

export default async function CatalogPage() {
  const user = await requireUser("catalog.manage");
  const [tours, items] = await Promise.all([
    db.tour.findMany({ where: { orgId: user.org.id }, orderBy: { title: "asc" } }),
    db.posItem.findMany({ where: { orgId: user.org.id }, orderBy: [{ category: "asc" }, { name: "asc" }] }),
  ]);
  return (
    <CatalogClient
      shopSlug={user.org.slug}
      tours={tours.map((t) => ({
        id: t.id, title: t.title, slug: t.slug, location: t.location, days: t.days, price: t.price, seats: t.seats,
        category: t.category as "Аялал", emoji: t.emoji, gradient: t.gradient, description: t.description, includes: JSON.parse(t.includes) as string[], active: t.active,
      }))}
      items={items.map((i) => ({ id: i.id, name: i.name, price: i.price, category: i.category as "Хоол", emoji: i.emoji, active: i.active }))}
    />
  );
}
