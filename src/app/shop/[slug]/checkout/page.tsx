import { getShop } from "@/lib/server/shop";
import { CheckoutClient } from "./client";

export default async function CheckoutPage({ params }: PageProps<"/shop/[slug]/checkout">) {
  const { slug } = await params;
  const { org, tours } = await getShop(slug);
  return <CheckoutClient slug={org.slug} tours={tours} />;
}
