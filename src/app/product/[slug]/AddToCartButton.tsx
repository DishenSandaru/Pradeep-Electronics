
"use client";

import { useState } from "react";
import { addToCart } from "@/lib/cart";

type Props = {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    imageUrl: string | null;
  };
  inStock: boolean;
  /** Product cards: outline-free button with no extra link below it. */
  compact?: boolean;
};

export default function AddToCartButton({
  product,
  inStock,
  compact = false,
}: Props) {
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  function handleAddToCart() {
    if (!inStock) return;

    setError("");
    setAdded(false);

    try {
      addToCart({
        productId: product.id,
        name: product.name,
        slug: product.slug,
        unitPrice: product.price,
        imageUrl: product.imageUrl,
      });

      setAdded(true);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not add product."
      );
    }
  }

  return (
    <div>
      <button
        type="button"
        disabled={!inStock}
        onClick={handleAddToCart}
        className={`sf-btn sf-btn-gold w-full ${compact ? "" : "!min-h-13"}`}
      >
        {!inStock
          ? "Out of Stock"
          : added
            ? compact
              ? "Added. Add another?"
              : "✓ Added to Cart"
            : "Add to Cart"}
      </button>

      {added && !compact && (
        <a
          href="/cart"
          className="mt-3 block text-center text-sm font-medium text-gold-light hover:underline"
        >
          View Shopping Cart →
        </a>
      )}

      {error && (
        <p role="alert" className="mt-3 text-center text-sm text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
