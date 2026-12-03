import { getShop } from "@/lib/server/shop";
import { CartClient } from "./client";

export default async function CartPage({ params }: PageProps<"/shop/[slug]/cart">) {
  const { slug } = await params;
  const { org, tours } = await getShop(slug);
  return <CartClient slug={org.slug} tours={tours} />;
}
