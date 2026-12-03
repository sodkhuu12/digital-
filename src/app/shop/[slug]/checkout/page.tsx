import type { Metadata } from "next";
import { getShop } from "@/lib/server/shop";
import { CheckoutClient } from "./client";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ params }: PageProps<"/shop/[slug]/checkout">) {
  const { slug } = await params;
  const { org, tours } = await getShop(slug);
  return <CheckoutClient org={org} tours={tours} />;
}
