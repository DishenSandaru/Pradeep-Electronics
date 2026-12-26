import Link from "next/link";
import AddToCartButton from "@/app/product/[slug]/AddToCartButton";
import { formatPrice, productInquiryLink } from "@/lib/storefront";
import StoreImage from "./StoreImage";

export type ProductCardData = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  brand: string | null;
  pricing_mode: "fixed" | "inquiry";
  price: number | string | null;
};

export default function ProductCard({
  product,
  image,
  category,
  inStock,
  editorial = false,
  shopLayout = false,
}: {
  product: ProductCardData;
  image: string | undefined;
  category: string;
  inStock: boolean;
  editorial?: boolean;
  shopLayout?: boolean;
}) {
  const purchasable = product.pricing_mode === "fixed" && product.price !== null;

  return (
    <article
      className={`sf-card sf-product group flex flex-col overflow-hidden rounded-lg ${
        editorial ? "bg-night" : ""
      } ${
        shopLayout
          ? "min-h-[32rem] lg:min-h-[30rem] xl:min-h-[29rem]"
          : ""
      }`}
    >
      <Link
        href={`/product/${product.slug}`}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block"
      >
        <StoreImage
          src={image}
          alt=""
          className="aspect-[4/3] overflow-hidden rounded-md !bg-[#f3ece0] border-b border-gold/20"
          imageClassName="p-3 sm:p-4 object-contain mix-blend-multiply transition duration-500 group-hover:scale-[1.03]"
        />
      </Link>

      <div
        className={`flex flex-1 flex-col ${editorial ? "border-t border-line p-4" : "p-4 sm:p-5"}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-mist">{category}</span>
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              inStock ? "text-gold-light" : "text-mist"
            }`}
          >
            <span className="h-1.5 w-1.5 bg-current" />
            {inStock ? "In stock" : "Out of stock"}
          </span>
        </div>

        <h3 className={`line-clamp-2 font-semibold leading-snug ${editorial ? "mt-2" : "mt-3"}`}>
          <Link
            href={`/product/${product.slug}`}
            className="transition hover:text-gold-light"
          >
            {product.name}
          </Link>
        </h3>

        {(product.brand || product.sku) && (
          <p className={`break-words text-xs text-dim ${editorial ? "mt-1" : "mt-1.5"}`}>
            {[product.brand, product.sku && `SKU ${product.sku}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}

        <div className={`mt-auto ${editorial ? "pt-4" : "pt-5"}`}>
          <p className="sf-price text-xl font-bold">
            {formatPrice(product.price)}
          </p>
          <p className={`text-xs text-dim ${editorial ? "mb-3 mt-1" : "mb-4 mt-1"}`}>
            {product.pricing_mode === "inquiry"
              ? "Price on request. Confirm with our shop."
              : "Fixed price"}
          </p>

          {purchasable ? (
            <div className="[&_.sf-btn]:rounded-md">
              <AddToCartButton
                compact
                product={{
                  id: product.id,
                  name: product.name,
                  slug: product.slug,
                  price: Number(product.price),
                  imageUrl: image ?? null,
                }}
                inStock={inStock}
              />
            </div>
          ) : (
            <a
              href={productInquiryLink(product)}
              className="sf-btn sf-btn-line w-full"
            >
              Inquire
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton({
  shopLayout = false,
}: {
  shopLayout?: boolean;
}) {
  return (
    <div
      className={`sf-card overflow-hidden rounded-lg ${
        shopLayout
          ? "min-h-[32rem] lg:min-h-[30rem] xl:min-h-[29rem]"
          : ""
      }`}
      aria-hidden="true"
    >
      <div className="sf-skeleton aspect-[4/3] rounded-md !bg-[#f3ece0]" />
      <div className="space-y-3 p-4 sm:p-5">
        <div className="sf-skeleton h-3 w-1/2" />
        <div className="sf-skeleton h-5 w-4/5" />
        <div className="sf-skeleton h-6 w-2/5" />
        <div className="sf-skeleton h-11" />
      </div>
    </div>
  );
}
