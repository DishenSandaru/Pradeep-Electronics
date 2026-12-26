
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Product = {
    id: string;
    name: string;
    slug: string;
    sku: string | null;
    brand: string | null;
    description: string | null;
    category_id: string | null;
    pricing_mode: "fixed" | "inquiry";
    price: number | string | null;
};

type Category = {
    id: string;
    name: string;
    slug: string;
};

type ProductImage = {
    product_id: string;
    image_url: string;
    alt_text: string | null;
    sort_order: number;
};

type Availability = {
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

export default function ShopPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [availability, setAvailability] = useState<Record<string, boolean>>({});
    const [categories, setCategories] = useState<Category[]>([]);
    const [images, setImages] = useState<ProductImage[]>([]);

    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [sortOrder, setSortOrder] = useState("newest");

    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    const loadProducts = useCallback(async () => {
        setLoading(true);
        setErrorMessage("");

        try {
            const supabase = createClient();

            const [
                productResult,
                categoryResult,
                imageResult,
                availabilityResult,
            ] = await Promise.all([
                // Existing product query
                supabase
                    .from("products")
                    .select("id, name, slug, sku, brand, description, category_id, pricing_mode, price")
                    .eq("is_active", true)
                    .order("created_at", { ascending: false }),

                // Existing category query
                supabase
                    .from("categories")
                    .select("id, name, slug")
                    .eq("is_active", true)
                    .order("sort_order", { ascending: true }),

                // Existing image query
                supabase
                    .from("product_images")
                    .select("product_id, image_url, alt_text, sort_order")
                    .order("sort_order", { ascending: true }),

                // Public stock availability
                supabase.rpc("get_public_product_availability"),
            ]);

            if (productResult.error) throw productResult.error;
            if (categoryResult.error) throw categoryResult.error;
            if (imageResult.error) throw imageResult.error;
            if (availabilityResult.error) throw availabilityResult.error;

            setProducts((productResult.data ?? []) as Product[]);
            setCategories((categoryResult.data ?? []) as Category[]);
            setImages((imageResult.data ?? []) as ProductImage[]);

            const availabilityRows = (availabilityResult.data ?? []) as Availability[];
            setAvailability(
                Object.fromEntries(
                    availabilityRows.map((item) => [item.product_id, item.in_stock])
                )
            );
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Could not load products."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadProducts();
    }, [loadProducts]);

    const categoryNames = useMemo(() => {
        return Object.fromEntries(
            categories.map((category) => [category.id, category.name])
        );
    }, [categories]);

    const imageMap = useMemo(() => {
        const result: Record<string, string> = {};

        for (const image of images) {
            if (!result[image.product_id]) {
                result[image.product_id] = image.image_url;
            }
        }

        return result;
    }, [images]);

    const filteredProducts = useMemo(() => {
        const query = search.trim().toLowerCase();

        let result = products.filter((product) => {
            const matchesSearch = [
                product.name,
                product.brand ?? "",
                product.sku ?? "",
                product.description ?? "",
            ].some((value) => value.toLowerCase().includes(query));

            const matchesCategory =
                selectedCategory === "all" ||
                product.category_id === selectedCategory;

            return matchesSearch && matchesCategory;
        });

        if (sortOrder === "price-low") {
            result = [...result].sort(
                (a, b) => Number(a.price ?? Infinity) - Number(b.price ?? Infinity)
            );
        }

        if (sortOrder === "price-high") {
            result = [...result].sort(
                (a, b) => Number(b.price ?? -Infinity) - Number(a.price ?? -Infinity)
            );
        }

        if (sortOrder === "name") {
            result = [...result].sort((a, b) =>
                a.name.localeCompare(b.name)
            );
        }

        return result;
    }, [products, search, selectedCategory, sortOrder]);

    return (
        <main className="min-h-screen bg-[#F5F6F8] text-[#10233B]">

            {/* Announcement */}
            <div className="bg-[#071426] px-4 py-2 text-center text-xs text-white">
                Your Trusted Electronics Partner – Ratnapura, Sri Lanka
            </div>

            {/* Header */}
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
                        href="/"
                        className="shrink-0 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium hover:border-[#D5A84B]"
                    >
                        Home
                    </Link>

                </div>
            </header>

            {/* Shop Hero */}
            <section className="bg-[#10233B] px-5 py-12 text-white sm:py-16">
                <div className="mx-auto max-w-7xl">

                    <p className="text-sm font-semibold tracking-[0.2em] text-[#D5A84B]">
                        OUR ONLINE STORE
                    </p>

                    <h2 className="mt-4 text-3xl font-bold sm:text-5xl">
                        Explore Our Products
                    </h2>

                    <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-300 sm:text-base">
                        Discover electronic components, appliances, speakers,
                        accessories and more from Pradeep Radio Electronics.
                    </p>

                    <div className="mt-7 flex flex-wrap gap-3 text-xs text-gray-300">
                        <span className="rounded-full border border-white/15 px-4 py-2">
                            Quality Electronics
                        </span>

                        <span className="rounded-full border border-white/15 px-4 py-2">
                            Islandwide Delivery
                        </span>

                        <span className="rounded-full border border-white/15 px-4 py-2">
                            Shop Pickup Available
                        </span>
                    </div>

                </div>
            </section>

            {/* Products Section */}
            <section className="mx-auto max-w-7xl px-5 py-10 sm:py-14">

                <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="text-sm font-semibold text-[#B58A36]">
                            PRODUCT COLLECTION
                        </p>

                        <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                            Shop Electronics
                        </h2>

                        <p className="mt-2 text-sm text-gray-500">
                            Find the products you need.
                        </p>
                    </div>

                    <div className="w-full lg:max-w-md">
                        <label className="mb-2 block text-sm font-medium">
                            Search Products
                        </label>

                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search products, brands or SKU..."
                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D5A84B] focus:ring-2 focus:ring-[#D5A84B]/20"
                        />
                    </div>
                </div>

                {/* Category Filters */}
                <div className="mb-8">
                    <p className="mb-3 text-sm font-semibold">
                        Browse Categories
                    </p>

                    <div className="flex flex-wrap gap-2">

                        <button
                            type="button"
                            onClick={() => setSelectedCategory("all")}
                            className={`rounded-full px-4 py-2 text-sm font-medium transition ${selectedCategory === "all"
                                ? "bg-[#10233B] text-white"
                                : "border border-gray-200 bg-white hover:border-[#D5A84B]"
                                }`}
                        >
                            All Products
                        </button>

                        {categories.map((category) => (
                            <button
                                key={category.id}
                                type="button"
                                onClick={() => setSelectedCategory(category.id)}
                                className={`rounded-full px-4 py-2 text-sm font-medium transition ${selectedCategory === category.id
                                    ? "bg-[#10233B] text-white"
                                    : "border border-gray-200 bg-white hover:border-[#D5A84B]"
                                    }`}
                            >
                                {category.name}
                            </button>
                        ))}

                    </div>
                </div>

                {/* Sort and Result Count */}
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-gray-500">
                        Showing{" "}
                        <strong className="text-[#10233B]">
                            {filteredProducts.length}
                        </strong>{" "}
                        products
                    </p>

                    <select
                        value={sortOrder}
                        onChange={(event) => setSortOrder(event.target.value)}
                        className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm outline-none focus:border-[#D5A84B]"
                    >
                        <option value="newest">Newest First</option>
                        <option value="name">Name A – Z</option>
                        <option value="price-low">Price: Low to High</option>
                        <option value="price-high">Price: High to Low</option>
                    </select>
                </div>

                {errorMessage && (
                    <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {errorMessage}
                    </div>
                )}

                {loading ? (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {Array.from({ length: 8 }).map((_, index) => (
                            <div
                                key={index}
                                className="animate-pulse overflow-hidden rounded-xl bg-white"
                            >
                                <div className="aspect-square bg-gray-200" />
                                <div className="space-y-3 p-5">
                                    <div className="h-4 w-3/4 rounded bg-gray-200" />
                                    <div className="h-4 w-1/2 rounded bg-gray-200" />
                                    <div className="h-8 rounded bg-gray-200" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-300 bg-white py-20 text-center">
                        <div className="text-5xl">🔎</div>

                        <h3 className="mt-5 text-lg font-semibold">
                            No Products Found
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                            Try another search or category.
                        </p>

                        <button
                            type="button"
                            onClick={() => {
                                setSearch("");
                                setSelectedCategory("all");
                            }}
                            className="mt-5 rounded-lg bg-[#10233B] px-5 py-3 text-sm font-semibold text-white"
                        >
                            Clear Filters
                        </button>
                    </div>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

                        {filteredProducts.map((product) => {
                            const image = imageMap[product.id];
                            const inStock = availability[product.id] ?? false;

                            return (
                                <article
                                    key={product.id}
                                    className="group overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:-translate-y-1 hover:border-[#D5A84B]/60 hover:shadow-xl"
                                >

                                    <div className="relative aspect-square overflow-hidden bg-gray-100">

                                        {image ? (
                                            <img
                                                src={image}
                                                alt={product.name}
                                                loading="lazy"
                                                className="h-full w-full object-contain p-5 transition duration-500 group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex h-full items-center justify-center text-7xl text-gray-300">
                                                📦
                                            </div>
                                        )}

                                        {product.pricing_mode === "inquiry" && (
                                            <span className="absolute left-3 top-3 rounded-full bg-[#10233B] px-3 py-1.5 text-[10px] font-semibold text-white">
                                                PRICE ON REQUEST
                                            </span>
                                        )}

                                        <span
                                            className={`absolute bottom-3 left-3 rounded-full px-3 py-1.5 text-[10px] font-bold ${
                                                inStock
                                                    ? "bg-green-600 text-white"
                                                    : "bg-red-600 text-white"
                                            }`}
                                        >
                                            {inStock ? "IN STOCK" : "OUT OF STOCK"}
                                        </span>

                                    </div>

                                    <div className="p-5">

                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B58A36]">
                                            {product.category_id
                                                ? categoryNames[product.category_id] || "Electronics"
                                                : "Electronics"}
                                        </p>

                                        <h3 className="mt-2 line-clamp-2 min-h-12 text-base font-semibold text-[#10233B]">
                                            <Link
                                                href={`/product/${product.slug}`}
                                                className="hover:text-[#B58A36]"
                                            >
                                                {product.name}
                                            </Link>
                                        </h3>

                                        {product.brand && (
                                            <p className="mt-2 text-xs text-gray-500">
                                                Brand: {product.brand}
                                            </p>
                                        )}

                                        {product.sku && (
                                            <p className="mt-1 text-xs text-gray-400">
                                                SKU: {product.sku}
                                            </p>
                                        )}

                                        <div className="mt-5 border-t border-gray-100 pt-4">
                                            <p className="text-lg font-bold text-[#10233B]">
                                                {formatPrice(product.price)}
                                            </p>

                                            <p className="mt-2 text-xs text-gray-400">
                                                {product.pricing_mode === "inquiry"
                                                    ? "Contact our shop for the latest price."
                                                    : "Price shown in Sri Lankan Rupees."}
                                            </p>
                                        </div>
                                        <Link
                                            href={`/product/${product.slug}`}
                                            className="mt-4 block w-full rounded-lg bg-[#10233B] px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#1A385B]"
                                        >
                                            View Product Details →
                                        </Link>

                                    </div>
                                </article>
                            );
                        })}

                    </div>
                )}

            </section>

            {/* Footer */}
            <footer className="bg-[#071426] px-5 py-10 text-white">
                <div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-2">

                    <div>
                        <h3 className="text-lg font-bold">
                            PRADEEP RADIO ELECTRONICS
                        </h3>

                        <p className="mt-1 text-sm font-medium text-[#D5A84B]">
                            & SASANDI ENTERPRISES
                        </p>

                        <p className="mt-4 text-sm text-gray-400">
                            Your Trusted Electronics Partner.
                        </p>
                    </div>

                    <div>
                        <h3 className="font-semibold">Visit Our Shop</h3>

                        <p className="mt-3 text-sm leading-7 text-gray-400">
                            209, Goodshed Road,
                            <br />
                            Ratnapura, Sri Lanka.
                        </p>

                        <a
                            href="mailto:pradeepradioelectronics@gmail.com"
                            className="mt-2 inline-block text-sm text-[#D5A84B] hover:underline"
                        >
                            pradeepradioelectronics@gmail.com
                        </a>
                    </div>

                </div>

                <div className="mx-auto mt-8 max-w-7xl border-t border-white/10 pt-5 text-center text-xs text-gray-500">
                    © 2026 Pradeep Radio Electronics & Sasandi Enterprises.
                    All rights reserved.
                </div>
            </footer>

        </main>
    );
}
