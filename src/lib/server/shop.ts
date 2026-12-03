import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "./db";

export type ShopTour = {
  id: string; slug: string; title: string; location: string; days: number; price: number; rating: number;
  category: string; gradient: string; emoji: string; description: string; includes: string[]; seats: number;
};

export const getShop = cache(async (slug: string) => {
  const org = await db.organization.findUnique({ where: { slug } });
  if (!org) notFound();
  const tours = await db.tour.findMany({ where: { orgId: org.id, active: true }, orderBy: { rating: "desc" } });
  return {
    org: { id: org.id, name: org.name, slug: org.slug },
    tours: tours.map<ShopTour>((t) => ({
      id: t.id, slug: t.slug, title: t.title, location: t.location, days: t.days, price: t.price, rating: t.rating,
      category: t.category, gradient: t.gradient, emoji: t.emoji, description: t.description, includes: JSON.parse(t.includes), seats: t.seats,
    })),
  };
});
