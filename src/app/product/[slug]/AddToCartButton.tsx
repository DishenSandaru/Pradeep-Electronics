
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
};

export default function AddToCartButton({ product, inStock }: Props) {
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
        className="w-full rounded-xl bg-[#D5A84B] px-6 py-4 text-sm font-bold text-[#071426] transition hover:bg-[#E6BD68] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
      >
        {!inStock
          ? "Out of Stock"
          : added
            ? "✓ Added to Cart"
            : "Add to Cart"}
      </button>

      {added && (
        <a
          href="/cart"
          className="mt-3 block text-center text-sm font-medium text-[#B58A36] hover:underline"
        >
          View Shopping Cart →
        </a>
      )}

      {error && (
        <p className="mt-3 text-center text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
