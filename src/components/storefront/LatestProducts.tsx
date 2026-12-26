import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ProductCard, {
  ProductCardSkeleton,
  type ProductCardData,
} from "./ProductCard";
import SectionIndex from "./SectionIndex";

const LIMIT = 4;

/** Newest active products. Read-only; the section is omitted if loading fails. */
export default async function LatestProducts() {
  const supabase = await createClient();

  const { data: products, error } = await supabase
    .from("products")
    .select("id, name, slug, sku, brand, category_id, pricing_mode, price")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(LIMIT);

  if (error || !products?.length) return null;

  const [images, categories, availability] = await Promise.all([
    supabase
      .from("product_images")
      .select("product_id, image_url")
      .in(
        "product_id",
        products.map((product) => product.id)
      )
      .order("sort_order", { ascending: true }),
    supabase.from("categories").select("id, name").eq("is_active", true),
    supabase.rpc("get_public_product_availability"),
  ]);

  // Never show a wrong stock status: leave the section out instead.
  if (availability.error) return null;

  const stock = (availability.data ?? []) as {
    product_id: string;
    in_stock: boolean;
  }[];

  return (
    <LatestSection>
      {(products as (ProductCardData & { category_id: string | null })[]).map(
        (product) => (
          <ProductCard
            key={product.id}
            product={product}
            image={
              images.data?.find((row) => row.product_id === product.id)
                ?.image_url
            }
            category={
              categories.data?.find((row) => row.id === product.category_id)
                ?.name ?? "Electronics"
            }
            inStock={
              stock.find((row) => row.product_id === product.id)?.in_stock ??
              false
            }
            editorial
          />
        )
      )}
    </LatestSection>
  );
}

export function LatestProductsSkeleton() {
  return (
    <LatestSection>
      {Array.from({ length: LIMIT }, (_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </LatestSection>
  );
}

function LatestSection({ children }: { children: React.ReactNode }) {
  return (
    <section className="sf-rule bg-umber">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <SectionIndex>Recently added</SectionIndex>
            <h2 className="sf-display mt-4 text-4xl sm:text-5xl">
              New in the shop
            </h2>
            <p className="mt-4 text-mist">
              Prices in Sri Lankan Rupees, with live stock status.
            </p>
          </div>
          <Link
            href="/shop"
            className="border-b border-gold pb-2 text-sm font-semibold text-gold-light"
          >
            See all products
          </Link>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {children}
        </div>
      </div>
    </section>
  );
}
