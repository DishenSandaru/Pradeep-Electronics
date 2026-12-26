import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StoreImage from "@/components/storefront/StoreImage";
import StoreShell from "@/components/storefront/StoreShell";
import { formatPrice, productInquiryLink, STORE_EMAIL } from "@/lib/storefront";
import AddToCartButton from "./AddToCartButton";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

type PublicAvailability = {
  product_id: string;
  in_stock: boolean;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("products")
    .select("name, description")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!data) return {};

  return {
    title: data.name,
    description: data.description?.slice(0, 160) || undefined,
  };
}

export default async function ProductDetailsPage({
  params,
}: ProductPageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: product, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    throw new Error("Could not load product details.");
  }

  if (!product) {
    notFound();
  }

  const [imageResult, categoryResult, availabilityResult] = await Promise.all([
    supabase
      .from("product_images")
      .select("id, image_url, alt_text, sort_order")
      .eq("product_id", product.id)
      .order("sort_order", { ascending: true }),

    product.category_id
      ? supabase
          .from("categories")
          .select("name")
          .eq("id", product.category_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),

    supabase.rpc("get_public_product_availability"),
  ]);

  if (imageResult.error) {
    throw new Error("Could not load product images.");
  }

  if (categoryResult.error) {
    throw new Error("Could not load product category.");
  }

  if (availabilityResult.error) {
    throw new Error("Could not load product availability.");
  }

  const images = imageResult.data ?? [];
  const categoryName = categoryResult.data?.name ?? "Electronics";

  const availabilityRows =
    (availabilityResult.data ?? []) as PublicAvailability[];

  const inStock =
    availabilityRows.find((item) => item.product_id === product.id)?.in_stock ??
    false;

  const inquiryLink = productInquiryLink(product);

  return (
    <StoreShell>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-7 text-sm text-mist">
          <Link href="/" className="hover:text-gold-light">
            Home
          </Link>
          <span className="mx-2 text-dim">/</span>
          <Link href="/shop" className="hover:text-gold-light">
            Shop
          </Link>
          <span className="mx-2 text-dim">/</span>
          <span className="text-snow">{product.name}</span>
        </nav>

        <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
          <section aria-label="Product images" className="lg:sticky lg:top-22">
            <StoreImage
              src={images[0]?.image_url}
              alt={images[0]?.alt_text || product.name}
              className="aspect-square border border-line"
              imageClassName="p-6"
              eager
            />

            {images.length > 1 && (
              <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
                {images.slice(1).map((image) => (
                  <StoreImage
                    key={image.id}
                    src={image.image_url}
                    alt={image.alt_text || product.name}
                    className="aspect-square border border-line"
                    imageClassName="p-2"
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <p className="text-sm text-gold-light">{categoryName}</p>

            <h1 className="sf-display mt-2 break-words text-3xl leading-tight sm:text-4xl">
              {product.name}
            </h1>

            <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-sm">
              {product.brand && (
                <div className="flex gap-2">
                  <dt className="text-dim">Brand</dt>
                  <dd className="font-medium">{product.brand}</dd>
                </div>
              )}
              {product.sku && (
                <div className="flex gap-2">
                  <dt className="text-dim">Product code</dt>
                  <dd className="font-medium">{product.sku}</dd>
                </div>
              )}
            </dl>

            <div className="sf-card mt-7 p-5 sm:p-7">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm text-mist">
                    {product.pricing_mode === "inquiry"
                      ? "Current selling price"
                      : "Product price"}
                  </p>
                  <p className="sf-price mt-1 text-3xl font-bold sm:text-4xl">
                    {formatPrice(product.price)}
                  </p>
                </div>
                <p
                  className={`inline-flex items-center gap-2 text-sm font-semibold ${
                    inStock ? "text-ok" : "text-bad"
                  }`}
                >
                  <span className="h-2 w-2 bg-current" />
                  {inStock ? "In stock" : "Currently out of stock"}
                </p>
              </div>

              {product.pricing_mode === "inquiry" && (
                <p className="mt-3 text-sm text-mist">
                  Contact our shop to confirm the latest price and availability.
                </p>
              )}

              <div className="mt-6 space-y-3">
                {product.pricing_mode === "fixed" && product.price !== null && (
                  <AddToCartButton
                    product={{
                      id: product.id,
                      name: product.name,
                      slug: product.slug,
                      price: Number(product.price),
                      imageUrl: images[0]?.image_url ?? null,
                    }}
                    inStock={inStock}
                  />
                )}

                <a
                  href={inquiryLink}
                  className={`sf-btn w-full !min-h-13 ${
                    product.pricing_mode === "inquiry"
                      ? "sf-btn-gold"
                      : "sf-btn-line"
                  }`}
                >
                  {product.pricing_mode === "inquiry"
                    ? "Enquire about this product"
                    : "Contact shop"}
                </a>

                <p className="break-words text-center text-xs text-dim">
                  Email: {STORE_EMAIL}
                </p>
              </div>
            </div>

            <h2 className="sf-rule mt-9 pt-9 text-lg font-semibold">Product description</h2>
            <p className="mt-3 max-w-prose whitespace-pre-line leading-7 text-mist">
              {product.description ||
                "Please contact our shop for further product information and specifications."}
            </p>

            <h2 className="sf-rule mt-9 pt-9 text-lg font-semibold">Delivery and pickup</h2>
            <p className="mt-3 max-w-prose leading-7 text-mist">
              Islandwide delivery, or collect from 209, Goodshed Road,
              Ratnapura. We confirm availability before your order is processed.
            </p>

            <Link href="/shop" className="sf-btn sf-btn-line mt-9">
              Continue shopping
            </Link>
          </section>
        </div>
      </div>
    </StoreShell>
  );
}
