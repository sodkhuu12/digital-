import type { Metadata } from "next";
import { getShop } from "@/lib/server/shop";
import { OrderLookup } from "./client";

export const metadata: Metadata = { title: "Order", robots: { index: false } };

export default async function OrderPage({ params }: PageProps<"/shop/[slug]/order">) {
  const { slug } = await params;
  const { org } = await getShop(slug);
  return <OrderLookup slug={org.slug} org={{ name: org.name, phone: org.phone, checkInTime: org.checkInTime, checkOutTime: org.checkOutTime }} />;
}
