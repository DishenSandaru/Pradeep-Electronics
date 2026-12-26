
"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Icon from "@/components/storefront/Icon";
import ProductCard, { ProductCardSkeleton } from "@/components/storefront/ProductCard";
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

export default function ShopCatalog({
    initialSearch,
    initialCategorySlug,
}: {
    initialSearch: string;
    initialCategorySlug: string;
}) {
    const [products, setProducts] = useState<Product[]>([]);
    const [availability, setAvailability] = useState<Record<string, boolean>>({});
    const [categories, setCategories] = useState<Category[]>([]);
    const [images, setImages] = useState<ProductImage[]>([]);

    const [search, setSearch] = useState(initialSearch);
    const [chosenCategory, setSelectedCategory] = useState<string | null>(null);
    const [sortOrder, setSortOrder] = useState("newest");

    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        async function loadProducts() {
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
        }

        void loadProducts();
    }, [attempt]);

    function retry() {
        setLoading(true);
        setErrorMessage("");
        setAttempt((current) => current + 1);
    }

    // Until the shopper picks a category, follow the one named in the link.
    const selectedCategory =
        chosenCategory ??
        categories.find((category) => category.slug === initialCategorySlug)?.id ??
        "all";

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
        <>
            <div className="relative isolate overflow-hidden border-b border-gold/20 bg-deep">
                <Image
                    src="/images/fullelectronics-img.jpg"
                    alt="Wide view of an electronics showroom"
                    fill
                    priority
                    sizes="100vw"
                    className="object-cover"
                />
                <div className="absolute inset-0 bg-[#0a0a0b]/80" />
                <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <h1 className="sf-display text-3xl sm:text-5xl">Shop electronics</h1>
                            <p className="mt-4 max-w-xl leading-7 text-mist">
                                Components, appliances, speakers and accessories. Delivered
                                islandwide or collected from our Ratnapura shop.
                            </p>
                        </div>

                        <div className="w-full lg:max-w-md">
                            <label htmlFor="product-search" className="sr-only">
                                Search products
                            </label>
                            <input
                                id="product-search"
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search products, brands or SKU..."
                                className="sf-input !rounded-none"
                            />
                        </div>
                    </div>

                    <div
                        role="group"
                        aria-label="Filter by category"
                        className="-mx-4 mt-9 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
                    >
                        {[{ id: "all", name: "All products" }, ...categories].map((category) => (
                            <button
                                key={category.id}
                                type="button"
                                aria-pressed={selectedCategory === category.id}
                                onClick={() => setSelectedCategory(category.id)}
                                className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap border !rounded-none px-4 text-sm font-medium transition ${
                                    selectedCategory === category.id
                                        ? "border-gold bg-gold text-night"
                                        : "border-gold/20 bg-panel text-mist hover:border-gold hover:text-snow"
                                }`}
                            >
                                {category.name}
                            </button>
                        ))}
                    </div>

                </div>
            </div>

            <div className="sf-rule bg-night">
                <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pb-24 lg:px-8">
                    <div className="mb-6 flex items-center justify-between gap-4">
                        <p aria-live="polite" className="min-w-0 text-sm text-mist">
                            {loading ? (
                                "Loading products..."
                            ) : (
                                <>
                                    <strong className="tabular-nums text-snow">
                                        {filteredProducts.length}
                                    </strong>{" "}
                                    {filteredProducts.length === 1 ? "product" : "products"}
                                </>
                            )}
                        </p>

                        <select
                            aria-label="Sort products"
                            value={sortOrder}
                            onChange={(event) => setSortOrder(event.target.value)}
                            className="sf-input !w-auto !max-w-[55%] !rounded-none min-w-0 !bg-night !text-sm !text-snow"
                        >
                            <option className="bg-night text-snow" value="newest">Newest First</option>
                            <option className="bg-night text-snow" value="name">Name A – Z</option>
                            <option className="bg-night text-snow" value="price-low">Price: Low to High</option>
                            <option className="bg-night text-snow" value="price-high">Price: High to Low</option>
                        </select>
                    </div>

                    {errorMessage ? (
                        <div role="alert" className="sf-notice sf-notice-bad px-5 py-10 text-center">
                            <p className="font-semibold">Products could not be loaded</p>
                            <p className="mt-2 text-sm text-bad">{errorMessage}</p>
                            <button type="button" onClick={retry} className="sf-btn sf-btn-line mt-5">
                                Try again
                            </button>
                        </div>
                    ) : loading ? (
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {Array.from({ length: 8 }).map((_, index) => (
                                <ProductCardSkeleton key={index} shopLayout />
                            ))}
                        </div>
                    ) : filteredProducts.length === 0 ? (
                        <div className="sf-card border-gold/20 px-5 py-16 text-center sm:py-20">
                            <span className="mx-auto block h-px w-12 bg-gold" />
                            <Icon name="search" className="mx-auto mt-7 h-10 w-10 text-gold" />
                            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.24em] text-gold-light">
                                Refine your search
                            </p>
                            <h2 className="sf-display mt-3 text-3xl sm:text-4xl">No products found</h2>
                            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-mist">
                                Try another search or category to explore the collection.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch("");
                                    setSelectedCategory("all");
                                }}
                                className="sf-btn sf-btn-gold !rounded-none mt-6"
                            >
                                Clear filters
                            </button>
                        </div>
                    ) : (
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredProducts.map((product) => (
                                <ProductCard
                                    key={product.id}
                                    product={product}
                                    image={imageMap[product.id]}
                                    category={
                                        (product.category_id && categoryNames[product.category_id]) ||
                                        "Electronics"
                                    }
                                    inStock={availability[product.id] ?? false}
                                    shopLayout
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
