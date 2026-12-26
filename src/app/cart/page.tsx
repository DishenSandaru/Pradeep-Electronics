
"use client";

import Link from "next/link";
import Icon from "@/components/storefront/Icon";
import QuantityStepper from "@/components/storefront/QuantityStepper";
import StoreImage from "@/components/storefront/StoreImage";
import StoreShell from "@/components/storefront/StoreShell";
import {
    clearCart,
    removeFromCart,
    updateCartQuantity,
} from "@/lib/cart";
import { useCart } from "@/lib/use-cart";

function formatPrice(value: number) {
    return new Intl.NumberFormat("en-LK", {
        style: "currency",
        currency: "LKR",
        maximumFractionDigits: 2,
    }).format(value);
}

export default function CartPage() {
    const { items, loaded, subtotal, totalQuantity } = useCart();

    function handleClearCart() {
        if (!window.confirm("Remove all products from your cart?")) return;

        clearCart();
    }

    return (
        <StoreShell>


            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">

                <div className="mb-8">

                    <h1 className="sf-display text-3xl">
                        Shopping Cart
                    </h1>

                    <p className="mt-2 text-sm text-mist">
                        Review your selected products before checkout.
                    </p>
                </div>

                {!loaded ? (
                    <div className="sf-card py-20 text-center text-mist">
                        Loading your cart...
                    </div>
                ) : items.length === 0 ? (
                    <div className="sf-card px-5 py-20 text-center">

                        <Icon name="cart" className="mx-auto h-12 w-12 text-dim" />

                        <h2 className="mt-5 text-xl font-bold">
                            Your Cart is Empty
                        </h2>

                        <p className="mt-2 text-sm text-mist">
                            You have not added any products yet.
                        </p>

                        <Link
                            href="/shop"
                            className="sf-btn sf-btn-gold mt-7"
                        >
                            Browse Products
                        </Link>

                    </div>
                ) : (
                    <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">

                        {/* Cart Items */}
                        <section className="sf-card p-5 sm:p-7">

                            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                                <h2 className="text-lg font-semibold">
                                    Cart Items ({totalQuantity})
                                </h2>

                                <button
                                    type="button"
                                    onClick={handleClearCart}
                                    className="text-sm font-medium text-bad hover:underline"
                                >
                                    Clear Cart
                                </button>
                            </div>

                            <div className="space-y-5">

                                {items.map((item) => (
                                    <article
                                        key={item.productId}
                                        className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-center"
                                    >

                                        <Link
                                            href={`/product/${item.slug}`}
                                            className="shrink-0"
                                        >
                                            <StoreImage
                                                src={item.imageUrl}
                                                alt={item.name}
                                                className="h-28 w-full sm:w-28"
                                                imageClassName="p-2"
                                            />
                                        </Link>

                                        <div className="min-w-0 flex-1">
                                            <Link
                                                href={`/product/${item.slug}`}
                                                className="font-semibold hover:text-gold-light"
                                            >
                                                {item.name}
                                            </Link>

                                            <p className="mt-2 text-sm text-mist">
                                                {formatPrice(item.unitPrice)}
                                            </p>

                                            <button
                                                type="button"
                                                onClick={() => removeFromCart(item.productId)}
                                                className="mt-3 text-xs font-medium text-bad hover:underline"
                                            >
                                                Remove
                                            </button>
                                        </div>

                                        <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
                                            <QuantityStepper
                                                name={item.name}
                                                quantity={item.quantity}
                                                onChange={(quantity) =>
                                                    updateCartQuantity(item.productId, quantity)
                                                }
                                            />

                                            <p className="font-bold">
                                                {formatPrice(item.unitPrice * item.quantity)}
                                            </p>
                                        </div>

                                    </article>
                                ))}

                            </div>

                            <Link
                                href="/shop"
                                className="mt-6 inline-block text-sm font-semibold text-gold-light hover:underline"
                            >
                                ← Continue Shopping
                            </Link>

                        </section>

                        {/* Cart Summary */}
                        <aside className="sf-card p-6">

                            <h2 className="text-lg font-semibold">
                                Order Summary
                            </h2>

                            <div className="mt-6 flex justify-between gap-4 text-sm text-mist">
                                <span>Total Items</span>
                                <span>{totalQuantity}</span>
                            </div>

                            <div className="mt-4 flex justify-between gap-4 text-sm text-mist">
                                <span>Products Subtotal</span>
                                <span>{formatPrice(subtotal)}</span>
                            </div>

                            <div className="mt-4 flex justify-between gap-4 text-sm text-mist">
                                <span>Delivery Fee</span>
                                <span>Calculated at checkout</span>
                            </div>

                            <div className="mt-6 border-t border-line pt-5">
                                <div className="flex items-center justify-between gap-4">
                                    <span className="font-semibold">Subtotal</span>

                                    <span className="text-xl font-bold text-snow">
                                        {formatPrice(subtotal)}
                                    </span>
                                </div>

                                <p className="mt-3 text-xs leading-5 text-mist">
                                    Final price and available stock will be checked again
                                    before your order is confirmed.
                                </p>
                            </div>

                            <Link
                                href="/checkout"
                                className="sf-btn sf-btn-gold mt-6 w-full"
                            >
                                Proceed to Checkout →
                            </Link>

                        </aside>

                    </div>
                )}

            </div>


        </StoreShell>
    );
}

