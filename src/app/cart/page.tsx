
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    clearCart,
    getCart,
    getCartEventName,
    removeFromCart,
    updateCartQuantity,
    type CartItem,
} from "@/lib/cart";

function formatPrice(value: number) {
    return new Intl.NumberFormat("en-LK", {
        style: "currency",
        currency: "LKR",
        maximumFractionDigits: 2,
    }).format(value);
}

export default function CartPage() {
    const [items, setItems] = useState<CartItem[]>([]);
    const [loaded, setLoaded] = useState(false);

    const refreshCart = useCallback(() => {
        setItems(getCart());
    }, []);

    useEffect(() => {
        refreshCart();
        setLoaded(true);

        const eventName = getCartEventName();

        window.addEventListener(eventName, refreshCart);

        return () => {
            window.removeEventListener(eventName, refreshCart);
        };
    }, [refreshCart]);

    const subtotal = useMemo(
        () =>
            items.reduce(
                (total, item) => total + item.unitPrice * item.quantity,
                0
            ),
        [items]
    );

    const totalQuantity = useMemo(
        () => items.reduce((total, item) => total + item.quantity, 0),
        [items]
    );

    function increaseQuantity(item: CartItem) {
        if (item.quantity >= 99) return;

        setItems(
            updateCartQuantity(item.productId, item.quantity + 1)
        );
    }

    function decreaseQuantity(item: CartItem) {
        if (item.quantity <= 1) return;

        setItems(
            updateCartQuantity(item.productId, item.quantity - 1)
        );
    }

    function handleRemove(productId: string) {
        setItems(removeFromCart(productId));
    }

    function handleClearCart() {
        if (!window.confirm("Remove all products from your cart?")) return;

        clearCart();
        setItems([]);
    }

    return (
        <main className="min-h-screen bg-[#F5F6F8] text-[#10233B]">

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
                            & SASANDI ENTERPRISES
                        </p>
                    </Link>

                    <Link
                        href="/shop"
                        className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium hover:border-[#D5A84B]"
                    >
                        Continue Shopping
                    </Link>

                </div>
            </header>

            <div className="mx-auto max-w-7xl px-5 py-10 sm:py-14">

                <div className="mb-8">
                    <p className="text-sm font-semibold tracking-wider text-[#B58A36]">
                        YOUR SELECTION
                    </p>

                    <h2 className="mt-2 text-3xl font-bold">
                        Shopping Cart
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                        Review your selected products before checkout.
                    </p>
                </div>

                {!loaded ? (
                    <div className="rounded-2xl border border-gray-200 bg-white py-20 text-center text-gray-500">
                        Loading your cart...
                    </div>
                ) : items.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white px-5 py-20 text-center">

                        <div className="text-6xl">🛒</div>

                        <h3 className="mt-5 text-xl font-bold">
                            Your Cart is Empty
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                            You have not added any products yet.
                        </p>

                        <Link
                            href="/shop"
                            className="mt-7 inline-flex rounded-xl bg-[#10233B] px-7 py-3 font-semibold text-white transition hover:bg-[#1A385B]"
                        >
                            Browse Products
                        </Link>

                    </div>
                ) : (
                    <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">

                        {/* Cart Items */}
                        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">

                            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                                <h3 className="text-lg font-semibold">
                                    Cart Items ({totalQuantity})
                                </h3>

                                <button
                                    type="button"
                                    onClick={handleClearCart}
                                    className="text-sm font-medium text-red-600 hover:underline"
                                >
                                    Clear Cart
                                </button>
                            </div>

                            <div className="space-y-5">

                                {items.map((item) => (
                                    <article
                                        key={item.productId}
                                        className="flex flex-col gap-4 border-b border-gray-100 pb-5 sm:flex-row sm:items-center"
                                    >

                                        <Link
                                            href={`/product/${item.slug}`}
                                            className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50 sm:w-28"
                                        >
                                            {item.imageUrl ? (
                                                <img
                                                    src={item.imageUrl}
                                                    alt={item.name}
                                                    className="h-full w-full object-contain p-2"
                                                />
                                            ) : (
                                                <span className="text-4xl text-gray-300">📦</span>
                                            )}
                                        </Link>

                                        <div className="min-w-0 flex-1">
                                            <Link
                                                href={`/product/${item.slug}`}
                                                className="font-semibold hover:text-[#B58A36]"
                                            >
                                                {item.name}
                                            </Link>

                                            <p className="mt-2 text-sm text-gray-500">
                                                {formatPrice(item.unitPrice)}
                                            </p>

                                            <button
                                                type="button"
                                                onClick={() => handleRemove(item.productId)}
                                                className="mt-3 text-xs font-medium text-red-600 hover:underline"
                                            >
                                                Remove
                                            </button>
                                        </div>

                                        <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
                                            <div className="flex items-center rounded-lg border border-gray-200">

                                                <button
                                                    type="button"
                                                    disabled={item.quantity <= 1}
                                                    onClick={() => decreaseQuantity(item)}
                                                    aria-label={`Decrease ${item.name} quantity`}
                                                    className="px-3 py-2 text-lg disabled:opacity-30"
                                                >
                                                    −
                                                </button>

                                                <span className="min-w-10 text-center text-sm font-semibold">
                                                    {item.quantity}
                                                </span>

                                                <button
                                                    type="button"
                                                    disabled={item.quantity >= 99}
                                                    onClick={() => increaseQuantity(item)}
                                                    aria-label={`Increase ${item.name} quantity`}
                                                    className="px-3 py-2 text-lg disabled:opacity-30"
                                                >
                                                    +
                                                </button>

                                            </div>

                                            <p className="font-bold">
                                                {formatPrice(item.unitPrice * item.quantity)}
                                            </p>
                                        </div>

                                    </article>
                                ))}

                            </div>

                            <Link
                                href="/shop"
                                className="mt-6 inline-block text-sm font-semibold text-[#B58A36] hover:underline"
                            >
                                ← Continue Shopping
                            </Link>

                        </section>

                        {/* Cart Summary */}
                        <aside className="rounded-2xl border border-gray-200 bg-white p-6">

                            <h3 className="text-lg font-semibold">
                                Order Summary
                            </h3>

                            <div className="mt-6 flex justify-between gap-4 text-sm text-gray-500">
                                <span>Total Items</span>
                                <span>{totalQuantity}</span>
                            </div>

                            <div className="mt-4 flex justify-between gap-4 text-sm text-gray-500">
                                <span>Products Subtotal</span>
                                <span>{formatPrice(subtotal)}</span>
                            </div>

                            <div className="mt-4 flex justify-between gap-4 text-sm text-gray-500">
                                <span>Delivery Fee</span>
                                <span>Calculated at checkout</span>
                            </div>

                            <div className="mt-6 border-t border-gray-100 pt-5">
                                <div className="flex items-center justify-between gap-4">
                                    <span className="font-semibold">Subtotal</span>

                                    <span className="text-xl font-bold text-[#10233B]">
                                        {formatPrice(subtotal)}
                                    </span>
                                </div>

                                <p className="mt-3 text-xs leading-5 text-gray-500">
                                    Final price and available stock will be checked again
                                    before your order is confirmed.
                                </p>
                            </div>

                            <Link
                                href="/checkout"
                                className="mt-6 flex w-full items-center justify-center rounded-xl bg-[#D5A84B] px-6 py-4 text-sm font-bold text-[#071426] transition hover:bg-[#E6BD68]"
                            >
                                Proceed to Checkout →
                            </Link>

                        </aside>

                    </div>
                )}

            </div>

            <footer className="bg-[#071426] px-5 py-8 text-center text-xs text-gray-500">
                © 2026 Pradeep Radio Electronics & Sasandi Enterprises.
                All rights reserved.
            </footer>

        </main>
    );
}

