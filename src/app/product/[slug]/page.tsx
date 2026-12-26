import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AddToCartButton from "./AddToCartButton";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

type PublicAvailability = {
  product_id: string;
  in_stock: boolean;
};

function formatPrice(value: number | string | null) {
  if (value === null) return "Contact for Price";

  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(Number(value));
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

  const subject = encodeURIComponent(`Product Inquiry - ${product.name}`);

  const emailBody = encodeURIComponent(
    `Hello Pradeep Radio Electronics,\n\nI would like to inquire about this product:\n\nProduct: ${product.name}\nSKU: ${product.sku ?? "Not available"}\n\nPlease provide more details.\n\nThank you.`
  );

  const inquiryLink = `mailto:pradeepradioelectronics@gmail.com?subject=${subject}&body=${emailBody}`;

  return (
    <main className="min-h-screen bg-[#F5F6F8] text-[#10233B]">
      {/* Header */}
      <div className="bg-[#071426] px-4 py-2 text-center text-xs text-white">
        Your Trusted Electronics Partner – Ratnapura, Sri Lanka
      </div>

      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5">
          <Link href="/" className="min-w-0">
            <h1 className="text-lg font-bold tracking-wide">
              PRADEEP RADIO ELECTRONICS
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              &amp; SASANDI ENTERPRISES
            </p>
          </Link>

          <Link
            href="/shop"
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium hover:border-[#D5A84B]"
          >
            ← Back to Shop
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:py-14">
        <div className="mb-7 text-sm text-gray-500">
          <Link href="/" className="hover:text-[#B58A36]">
            Home
          </Link>
          <span className="mx-2">/</span>
          <Link href="/shop" className="hover:text-[#B58A36]">
            Shop
          </Link>
          <span className="mx-2">/</span>
          <span className="text-[#10233B]">{product.name}</span>
        </div>

        <div className="grid gap-10 lg:grid-cols-2">
          {/* Product Images */}
          <section>
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-white">
              {images.length > 0 ? (
                <img
                  src={images[0].image_url}
                  alt={images[0].alt_text || product.name}
                  className="h-full w-full object-contain p-6"
                />
              ) : (
                <div className="text-8xl text-gray-300">📦</div>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
                {images.slice(1).map((image) => (
                  <div
                    key={image.id}
                    className="aspect-square overflow-hidden rounded-lg border border-gray-200 bg-white"
                  >
                    <img
                      src={image.image_url}
                      alt={image.alt_text || product.name}
                      className="h-full w-full object-contain p-2"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Product Information */}
          <section className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-9">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B58A36]">
              {categoryName}
            </p>

            <h2 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
              {product.name}
            </h2>

            {product.brand && (
              <p className="mt-4 text-sm text-gray-500">
                Brand:{" "}
                <span className="font-semibold text-[#10233B]">
                  {product.brand}
                </span>
              </p>
            )}

            {product.sku && (
              <p className="mt-2 text-sm text-gray-500">
                Product Code:{" "}
                <span className="font-medium text-[#10233B]">
                  {product.sku}
                </span>
              </p>
            )}

            {/* Price and Availability */}
            <div className="mt-7 border-y border-gray-100 py-6">
              <p className="text-sm text-gray-500">
                {product.pricing_mode === "inquiry"
                  ? "Current selling price"
                  : "Product price"}
              </p>

              <p className="mt-2 text-3xl font-bold text-[#10233B]">
                {formatPrice(product.price)}
              </p>

              <div
                className={`mt-4 inline-flex rounded-full px-4 py-2 text-sm font-semibold ${
                  inStock
                    ? "bg-green-50 text-green-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {inStock ? "✓ In Stock" : "Currently Out of Stock"}
              </div>

              {product.pricing_mode === "inquiry" && (
                <p className="mt-3 text-xs text-gray-500">
                  Contact our shop to confirm the latest price and availability.
                </p>
              )}
            </div>

            {/* Description */}
            <div className="mt-7">
              <h3 className="text-lg font-semibold">Product Description</h3>

              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-gray-600">
                {product.description ||
                  "Please contact our shop for further product information and specifications."}
              </p>
            </div>

            {/* Purchase and Inquiry Actions */}
            <div className="mt-8 space-y-3">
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
                className="flex w-full items-center justify-center rounded-xl border border-[#10233B] px-6 py-4 text-sm font-semibold text-[#10233B] transition hover:bg-gray-50"
              >
                {product.pricing_mode === "inquiry"
                  ? "Enquire About This Product"
                  : "Contact Shop"}
              </a>

              <p className="text-center text-xs text-gray-500">
                Email: pradeepradioelectronics@gmail.com
              </p>
            </div>
          </section>
        </div>

        {/* Shop Information */}
        <section className="mt-12 rounded-2xl bg-[#10233B] p-7 text-white sm:p-9">
          <h3 className="text-xl font-semibold">Need More Information?</h3>

          <p className="mt-3 text-sm leading-7 text-gray-300">
            Contact Pradeep Radio Electronics &amp; Sasandi Enterprises for
            product information, availability and ordering assistance.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="mailto:pradeepradioelectronics@gmail.com"
              className="rounded-lg bg-[#D5A84B] px-5 py-3 text-sm font-semibold text-[#071426] hover:bg-[#E6BD68]"
            >
              Email Our Shop
            </a>

            <Link
              href="/shop"
              className="rounded-lg border border-white/20 px-5 py-3 text-sm font-semibold hover:border-[#D5A84B]"
            >
              Continue Shopping
            </Link>
          </div>
        </section>
      </div>

      <footer className="bg-[#071426] px-5 py-8 text-center text-xs text-gray-500">
        © 2026 Pradeep Radio Electronics &amp; Sasandi Enterprises. All rights
        reserved.
      </footer>
    </main>
  );
}
