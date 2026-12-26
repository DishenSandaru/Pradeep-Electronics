import type { Metadata } from "next";
import StoreShell from "@/components/storefront/StoreShell";
import ShopCatalog from "./ShopCatalog";

export const metadata: Metadata = {
  title: "Shop electronics",
  description:
    "Browse electronic components, speakers, fans, appliances and accessories with prices in LKR and live stock status.",
};

type ShopPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const { q, category } = await searchParams;
  const search = typeof q === "string" ? q : "";
  const categorySlug = typeof category === "string" ? category : "";

  return (
    <StoreShell>
      {/* The key restarts the filters when a new search or category link is followed. */}
      <ShopCatalog
        key={`${search}|${categorySlug}`}
        initialSearch={search}
        initialCategorySlug={categorySlug}
      />
    </StoreShell>
  );
}
