import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { db } from "@/lib/server/db";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/shop`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];
  try {
    const orgs = await db.organization.findMany({
      select: { slug: true, tours: { where: { active: true }, select: { slug: true } }, _count: { select: { rooms: true } } },
    });
    for (const o of orgs) {
      pages.push({ url: `${base}/shop/${o.slug}`, changeFrequency: "daily", priority: 0.7 });
      if (o._count.rooms) pages.push({ url: `${base}/shop/${o.slug}/stay`, changeFrequency: "daily", priority: 0.7 });
      for (const tr of o.tours) pages.push({ url: `${base}/shop/${o.slug}/tour/${tr.slug}`, changeFrequency: "weekly", priority: 0.6 });
    }
  } catch {
    // Өгөгдлийн сан холбогдоогүй үед зөвхөн статик хуудсууд
  }
  return pages;
}
