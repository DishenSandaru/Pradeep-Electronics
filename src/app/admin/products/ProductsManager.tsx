
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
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
  is_active: boolean;
};

type Category = {
  id: string;
  name: string;
};

type Inventory = {
  product_id: string;
  stock_quantity: number;
};

type ProductImage = {
  product_id: string;
  image_url: string;
  created_at: string;
};

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatPrice(value: number | string | null) {
  if (value === null) return "Inquiry Only";

  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(Number(value));
}

export default function ProductsManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [images, setImages] = useState<ProductImage[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [brand, setBrand] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [pricingMode, setPricingMode] =
    useState<"fixed" | "inquiry">("fixed");
  const [price, setPrice] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [stockInputs, setStockInputs] = useState<Record<string, string>>({});
  const [stockSavingId, setStockSavingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const [
        productResult,
        categoryResult,
        inventoryResult,
        imageResult,
      ] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("categories")
          .select("id, name")
          .order("sort_order", { ascending: true }),

        supabase
          .from("inventory")
          .select("product_id, stock_quantity"),

        supabase
          .from("product_images")
          .select("product_id, image_url, created_at")
          .order("created_at", { ascending: false }),
      ]);

      if (productResult.error) throw productResult.error;
      if (categoryResult.error) throw categoryResult.error;
      if (inventoryResult.error) throw inventoryResult.error;
      if (imageResult.error) throw imageResult.error;

      setProducts((productResult.data ?? []) as Product[]);
      setCategories((categoryResult.data ?? []) as Category[]);
      setInventory((inventoryResult.data ?? []) as Inventory[]);
      setImages((imageResult.data ?? []) as ProductImage[]);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load products."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return products;

    return products.filter((product) =>
      [
        product.name,
        product.sku ?? "",
        product.brand ?? "",
      ].some((value) => value.toLowerCase().includes(query))
    );
  }, [products, search]);

  const categoryNames = useMemo(() => {
    return Object.fromEntries(
      categories.map((category) => [category.id, category.name])
    );
  }, [categories]);

  const stockByProduct = useMemo(() => {
    return Object.fromEntries(
      inventory.map((item) => [item.product_id, item.stock_quantity])
    );
  }, [inventory]);

  const imageByProduct = useMemo(() => {
    const result: Record<string, string> = {};

    for (const image of images) {
      if (!result[image.product_id]) {
        result[image.product_id] = image.image_url;
      }
    }

    return result;
  }, [images]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setSku("");
    setBrand("");
    setDescription("");
    setCategoryId("");
    setPricingMode("fixed");
    setPrice("");
    setSelectedFile(null);
  }

  function startEditing(product: Product) {
    setEditingId(product.id);
    setName(product.name);
    setSku(product.sku ?? "");
    setBrand(product.brand ?? "");
    setDescription(product.description ?? "");
    setCategoryId(product.category_id ?? "");
    setPricingMode(product.pricing_mode);
    setPrice(product.price === null ? "" : String(product.price));
    setSelectedFile(null);

    setSuccessMessage("");
    setErrorMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function uploadProductImage(productId: string, file: File) {
    const supabase = createClient();

    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const filePath = `${productId}/${Date.now()}-${safeFileName}`;

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from("product-images")
      .getPublicUrl(filePath);

    const { error: imageError } = await supabase
      .from("product_images")
      .insert({
        product_id: productId,
        image_url: data.publicUrl,
        alt_text: name.trim(),
        sort_order: 0,
      });

    if (imageError) throw imageError;
  }

  async function handleSaveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const supabase = createClient();

      const cleanName = name.trim();

      if (!cleanName) {
        throw new Error("Please enter a product name.");
      }

      let productPrice: number | null = null;

      if (pricingMode === "fixed") {
        productPrice = Number(price);

        if (
          price.trim() === "" ||
          !Number.isFinite(productPrice) ||
          productPrice < 0
        ) {
          throw new Error("Please enter a valid product price.");
        }
      }

      if (selectedFile) {
        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

        if (!allowedTypes.includes(selectedFile.type)) {
          throw new Error("Use a JPG, PNG or WebP image.");
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
          throw new Error("Image size must be 5 MB or less.");
        }
      }

      const productData = {
        name: cleanName,
        sku: sku.trim() || null,
        brand: brand.trim() || null,
        description: description.trim() || null,
        category_id: categoryId || null,
        pricing_mode: pricingMode,
        price: productPrice,
      };

      let productId = editingId;

      if (editingId) {
        const { error } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId);

        if (error) throw error;
      } else {
        const slug = `${makeSlug(cleanName) || "product"}-${crypto
          .randomUUID()
          .slice(0, 8)}`;

        const { data, error } = await supabase
          .from("products")
          .insert({
            ...productData,
            slug,
          })
          .select("id")
          .single();

        if (error) throw error;

        productId = data.id;
      }

      let imageWarning = "";

      if (selectedFile && productId) {
        try {
          await uploadProductImage(productId, selectedFile);
        } catch (error) {
          imageWarning =
            error instanceof Error ? error.message : "Image upload failed.";
        }
      }
      const wasEditing = Boolean(editingId);
      resetForm();
      await loadData();

      if (imageWarning) {
        setSuccessMessage(
          `Product saved, but the image could not be uploaded: ${imageWarning}`
        );
      } else {
        setSuccessMessage(
            wasEditing ? "Product updated successfully." : "Product added successfully."
        );
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not save product."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleProductStatus(product: Product) {
    const action = product.is_active ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} "${product.name}"?`
    );

    if (!confirmed) return;

    setErrorMessage("");
    setSuccessMessage("");

    const supabase = createClient();

    const { error } = await supabase
      .from("products")
      .update({ is_active: !product.is_active })
      .eq("id", product.id);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setSuccessMessage(
      product.is_active
        ? "Product deactivated."
        : "Product activated."
    );

    await loadData();
  }

  async function updateStock(product: Product) {
    const rawValue = stockInputs[product.id] ?? "";
    const quantityChange = Number(rawValue);

    if (!Number.isInteger(quantityChange) || quantityChange === 0) {
      setErrorMessage("Enter a non-zero whole number, such as 5 or -2.");
      return;
    }

    setStockSavingId(product.id);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase.rpc("adjust_product_stock", {
        p_product_id: product.id,
        p_quantity_change: quantityChange,
        p_note: "Manual stock update from admin products page",
      });

      if (error) throw error;

      setStockInputs((current) => ({
        ...current,
        [product.id]: "",
      }));

      setSuccessMessage("Stock updated successfully.");
      await loadData();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not update stock."
      );
    } finally {
      setStockSavingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-8 text-white sm:px-6 lg:px-8">

      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <a
              href="/admin"
              className="text-sm text-[#D5A84B] hover:underline"
            >
              ← Back to Dashboard
            </a>

            <h1 className="mt-3 text-3xl font-bold">
              Products Management
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Add, edit and manage your electronics products.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] px-5 py-3">
            <p className="text-xs text-gray-400">Total Products</p>
            <p className="mt-1 text-2xl font-bold text-[#D5A84B]">
              {products.length}
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="mb-5 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">
            {successMessage}
          </div>
        )}

        <section className="mb-10 rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">

          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">
                {editingId ? "Edit Product" : "Add New Product"}
              </h2>
              <p className="mt-1 text-xs text-gray-400">
                Enter product information below.
              </p>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-sm text-gray-300 hover:text-white"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSaveProduct} className="space-y-5">

            <div className="grid gap-5 md:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Product Name *
                </label>
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Example: 12V 5A Power Adapter"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  SKU / Product Code
                </label>
                <input
                  value={sku}
                  onChange={(event) => setSku(event.target.value)}
                  placeholder="Example: PRA-001"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Brand
                </label>
                <input
                  value={brand}
                  onChange={(event) => setBrand(event.target.value)}
                  placeholder="Enter brand name"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#D5A84B]"
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Pricing Type *
                </label>
                <select
                  value={pricingMode}
                  onChange={(event) =>
                    setPricingMode(event.target.value as "fixed" | "inquiry")
                  }
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#D5A84B]"
                >
                  <option value="fixed">Fixed Price</option>
                  <option value="inquiry">Inquiry Only</option>
                </select>
              </div>

              {pricingMode === "fixed" && (
                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Price (LKR) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#D5A84B]"
                  />
                </div>
              )}

            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Product Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe the product, specifications and features..."
                className="w-full resize-y rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#D5A84B]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Product Image (JPG, PNG or WebP - Max 5 MB)
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) =>
                  setSelectedFile(event.target.files?.[0] ?? null)
                }
                className="block w-full text-sm text-gray-300 file:mr-4 file:rounded-lg file:border-0 file:bg-[#D5A84B] file:px-4 file:py-2 file:font-semibold file:text-[#071426]"
              />
              {editingId && (
                <p className="mt-2 text-xs text-gray-500">
                  Choose a new image only when you want to add another product image.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#D5A84B] px-7 py-3 font-semibold text-[#071426] transition hover:bg-[#E6BD68] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Product"
                  : "Add Product"}
            </button>

          </form>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">

          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">All Products</h2>
              <p className="mt-1 text-xs text-gray-400">
                View and manage products in your store.
              </p>
            </div>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, SKU or brand..."
              className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-sm text-white outline-none focus:border-[#D5A84B] sm:max-w-xs"
            />
          </div>

          {loading ? (
            <p className="py-12 text-center text-gray-400">
              Loading products...
            </p>
          ) : visibleProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 py-12 text-center">
              <p className="text-lg font-medium">No products found</p>
              <p className="mt-2 text-sm text-gray-400">
                Add your first product using the form above.
              </p>
            </div>
          ) : (
            <div className="space-y-4">

              {visibleProducts.map((product) => {
                const stock = stockByProduct[product.id] ?? 0;
                const productImage = imageByProduct[product.id];

                return (
                  <article
                    key={product.id}
                    className="rounded-xl border border-white/10 bg-[#071426] p-4"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                      <div className="flex min-w-0 gap-4">

                        <div
                          className="h-24 w-24 shrink-0 rounded-lg border border-white/10 bg-[#10233B] bg-cover bg-center"
                          style={
                            productImage
                              ? { backgroundImage: `url("${productImage}")` }
                              : undefined
                          }
                        >
                          {!productImage && (
                            <div className="flex h-full items-center justify-center text-3xl">
                              📦
                            </div>
                          )}
                        </div>

                        <div className="min-w-0">
                          <h3 className="break-words font-semibold">
                            {product.name}
                          </h3>

                          <p className="mt-1 text-xs text-gray-400">
                            {product.sku || "No SKU"}
                            {product.brand ? ` • ${product.brand}` : ""}
                          </p>

                          <p className="mt-2 text-sm text-[#D5A84B]">
                            {formatPrice(product.price)}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            {product.category_id
                              ? categoryNames[product.category_id] || "Category unavailable"
                              : "Uncategorized"}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-2">
                            <span
                              className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                                product.is_active
                                  ? "bg-green-500/10 text-green-300"
                                  : "bg-gray-500/15 text-gray-400"
                              }`}
                            >
                              {product.is_active ? "ACTIVE" : "INACTIVE"}
                            </span>

                            <span className="rounded-full bg-blue-500/10 px-2 py-1 text-[10px] font-semibold text-blue-300">
                              STOCK: {stock}
                            </span>
                          </div>
                        </div>

                      </div>

                      <div className="flex flex-wrap gap-2 lg:justify-end">

                        <button
                          type="button"
                          onClick={() => startEditing(product)}
                          className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium hover:border-[#D5A84B] hover:text-[#D5A84B]"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleProductStatus(product)}
                          className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium hover:border-red-400 hover:text-red-300"
                        >
                          {product.is_active ? "Deactivate" : "Activate"}
                        </button>

                      </div>

                    </div>

                    <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-4 sm:flex-row sm:items-center">

                      <label className="text-xs text-gray-400">
                        Stock adjustment (+ add / - remove)
                      </label>

                      <input
                        type="number"
                        step="1"
                        value={stockInputs[product.id] ?? ""}
                        onChange={(event) =>
                          setStockInputs((current) => ({
                            ...current,
                            [product.id]: event.target.value,
                          }))
                        }
                        placeholder="Example: 10 or -2"
                        className="w-full rounded-lg border border-white/10 bg-[#10233B] px-3 py-2 text-sm text-white outline-none focus:border-[#D5A84B] sm:w-40"
                      />

                      <button
                        type="button"
                        onClick={() => updateStock(product)}
                        disabled={stockSavingId === product.id}
                        className="rounded-lg bg-[#D5A84B] px-4 py-2 text-xs font-semibold text-[#071426] hover:bg-[#E6BD68] disabled:opacity-50"
                      >
                        {stockSavingId === product.id ? "Updating..." : "Update Stock"}
                      </button>

                    </div>

                  </article>
                );
              })}

            </div>
          )}

        </section>

        <p className="mt-6 text-center text-xs text-gray-500">
          Pradeep Radio Electronics & Sasandi Enterprises
        </p>

      </div>

    </main>
  );
}
