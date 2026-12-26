
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  brand: string | null;
  is_active: boolean;
};

type InventoryRecord = {
  product_id: string;
  stock_quantity: number;
  low_stock_threshold: number;
  updated_at: string;
};

type StockMovement = {
  id: string;
  product_id: string;
  quantity_change: number;
  movement_type: string;
  note: string | null;
  created_at: string;
};

type FilterType = "all" | "low" | "out";

export default function InventoryManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");

  const [stockInputs, setStockInputs] = useState<Record<string, string>>({});
  const [thresholdInputs, setThresholdInputs] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [updatingStockId, setUpdatingStockId] = useState<string | null>(null);
  const [updatingThresholdId, setUpdatingThresholdId] = useState<string | null>(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const [productResult, inventoryResult, movementResult] =
        await Promise.all([
          supabase
            .from("products")
            .select("id, name, sku, brand, is_active")
            .order("name", { ascending: true }),

          supabase
            .from("inventory")
            .select("product_id, stock_quantity, low_stock_threshold, updated_at"),

          supabase
            .from("stock_movements")
            .select("id, product_id, quantity_change, movement_type, note, created_at")
            .order("created_at", { ascending: false })
            .limit(100),
        ]);

      if (productResult.error) throw productResult.error;
      if (inventoryResult.error) throw inventoryResult.error;
      if (movementResult.error) throw movementResult.error;

      setProducts((productResult.data ?? []) as Product[]);
      setInventory((inventoryResult.data ?? []) as InventoryRecord[]);
      setMovements((movementResult.data ?? []) as StockMovement[]);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load inventory."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const inventoryRows = useMemo(() => {
    const inventoryMap = new Map(
      inventory.map((item) => [item.product_id, item])
    );

    return products.map((product) => {
      const record = inventoryMap.get(product.id);

      return {
        ...product,
        stock_quantity: record?.stock_quantity ?? 0,
        low_stock_threshold: record?.low_stock_threshold ?? 5,
        updated_at: record?.updated_at ?? null,
      };
    });
  }, [products, inventory]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    return inventoryRows.filter((product) => {
      const matchesSearch = [
        product.name,
        product.sku ?? "",
        product.brand ?? "",
      ].some((value) => value.toLowerCase().includes(query));

      const isOutOfStock = product.stock_quantity === 0;
      const isLowStock =
        product.stock_quantity > 0 &&
        product.stock_quantity <= product.low_stock_threshold;

      const matchesFilter =
        filter === "all" ||
        (filter === "out" && isOutOfStock) ||
        (filter === "low" && isLowStock);

      return matchesSearch && matchesFilter;
    });
  }, [inventoryRows, search, filter]);

  const productNames = useMemo(() => {
    return Object.fromEntries(
      products.map((product) => [product.id, product.name])
    );
  }, [products]);

  const totalProducts = inventoryRows.length;
  const outOfStockCount = inventoryRows.filter(
    (item) => item.stock_quantity === 0
  ).length;

  const lowStockCount = inventoryRows.filter(
    (item) =>
      item.stock_quantity > 0 &&
      item.stock_quantity <= item.low_stock_threshold
  ).length;

  const totalUnits = inventoryRows.reduce(
    (total, item) => total + item.stock_quantity,
    0
  );

  async function updateStock(productId: string) {
    const rawValue = stockInputs[productId] ?? "";
    const quantityChange = Number(rawValue);

    if (!Number.isInteger(quantityChange) || quantityChange === 0) {
      setErrorMessage("Enter a non-zero whole number, such as 10 or -2.");
      setSuccessMessage("");
      return;
    }

    setUpdatingStockId(productId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase.rpc("adjust_product_stock", {
        p_product_id: productId,
        p_quantity_change: quantityChange,
        p_note: "Manual stock update from inventory page",
      });

      if (error) throw error;

      setStockInputs((current) => ({
        ...current,
        [productId]: "",
      }));

      setSuccessMessage("Stock quantity updated successfully.");
      await loadData();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not update stock."
      );
    } finally {
      setUpdatingStockId(null);
    }
  }

  async function updateThreshold(productId: string) {
    const rawValue = thresholdInputs[productId];

    if (rawValue === undefined || rawValue.trim() === "") {
      setErrorMessage("Enter a low-stock threshold.");
      setSuccessMessage("");
      return;
    }

    const threshold = Number(rawValue);

    if (!Number.isInteger(threshold) || threshold < 0) {
      setErrorMessage("Threshold must be zero or a positive whole number.");
      setSuccessMessage("");
      return;
    }

    setUpdatingThresholdId(productId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase
        .from("inventory")
        .update({
          low_stock_threshold: threshold,
          updated_at: new Date().toISOString(),
        })
        .eq("product_id", productId);

      if (error) throw error;

      setSuccessMessage("Low-stock alert threshold updated.");
      await loadData();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not update threshold."
      );
    } finally {
      setUpdatingThresholdId(null);
    }
  }

  function getStockStatus(quantity: number, threshold: number) {
    if (quantity === 0) {
      return {
        label: "OUT OF STOCK",
        classes: "bg-red-500/10 text-red-300",
      };
    }

    if (quantity <= threshold) {
      return {
        label: "LOW STOCK",
        classes: "bg-amber-500/10 text-amber-300",
      };
    }

    return {
      label: "IN STOCK",
      classes: "bg-green-500/10 text-green-300",
    };
  }

  function formatDate(value: string) {
    return new Intl.DateTimeFormat("en-LK", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8">
          <a
            href="/admin"
            className="text-sm text-[#D5A84B] hover:underline"
          >
            ← Back to Dashboard
          </a>

          <h1 className="mt-3 text-3xl font-bold">
            Inventory Management
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Monitor stock levels and manage inventory movements.
          </p>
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

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Total Products</p>
            <p className="mt-2 text-3xl font-bold text-white">
              {totalProducts}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Total Units in Stock</p>
            <p className="mt-2 text-3xl font-bold text-[#D5A84B]">
              {totalUnits}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Low Stock Products</p>
            <p className="mt-2 text-3xl font-bold text-amber-300">
              {lowStockCount}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Out of Stock</p>
            <p className="mt-2 text-3xl font-bold text-red-300">
              {outOfStockCount}
            </p>
          </div>

        </section>

        <section className="mb-8 rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">

          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Stock Overview</h2>
              <p className="mt-1 text-xs text-gray-400">
                Search products and adjust available quantities.
              </p>
            </div>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search product, SKU or brand..."
              className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-sm outline-none focus:border-[#D5A84B] lg:max-w-sm"
            />
          </div>

          <div className="mb-6 flex flex-wrap gap-2">
            {([
              ["all", "All Products"],
              ["low", "Low Stock"],
              ["out", "Out of Stock"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  filter === value
                    ? "bg-[#D5A84B] text-[#071426]"
                    : "border border-white/10 text-gray-300 hover:border-[#D5A84B]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="py-12 text-center text-gray-400">
              Loading inventory...
            </p>
          ) : filteredRows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 py-12 text-center">
              <p className="font-medium">No inventory items found.</p>
              <p className="mt-2 text-sm text-gray-400">
                Try a different search or filter.
              </p>
            </div>
          ) : (
            <div className="space-y-4">

              {filteredRows.map((product) => {
                const status = getStockStatus(
                  product.stock_quantity,
                  product.low_stock_threshold
                );

                return (
                  <article
                    key={product.id}
                    className="rounded-xl border border-white/10 bg-[#071426] p-4 sm:p-5"
                  >

                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

                      <div>
                        <h3 className="font-semibold">{product.name}</h3>

                        <p className="mt-1 text-xs text-gray-400">
                          {product.sku || "No SKU"}
                          {product.brand ? ` • ${product.brand}` : ""}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-[10px] font-semibold ${status.classes}`}
                          >
                            {status.label}
                          </span>

                          {!product.is_active && (
                            <span className="rounded-full bg-gray-500/15 px-3 py-1 text-[10px] font-semibold text-gray-400">
                              PRODUCT INACTIVE
                            </span>
                          )}
                        </div>

                        <p className="mt-3 text-sm text-gray-400">
                          Current Stock:{" "}
                          <span className="font-semibold text-white">
                            {product.stock_quantity}
                          </span>
                          {" "}units
                        </p>
                      </div>

                      <div className="grid w-full gap-3 sm:grid-cols-2 lg:max-w-xl">

                        <div className="rounded-lg border border-white/10 bg-[#10233B] p-3">
                          <label className="mb-2 block text-xs text-gray-400">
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
                            className="w-full rounded-lg border border-white/10 bg-[#071426] px-3 py-2 text-sm outline-none focus:border-[#D5A84B]"
                          />

                          <button
                            type="button"
                            onClick={() => updateStock(product.id)}
                            disabled={updatingStockId === product.id}
                            className="mt-2 w-full rounded-lg bg-[#D5A84B] px-3 py-2 text-xs font-semibold text-[#071426] hover:bg-[#E6BD68] disabled:opacity-50"
                          >
                            {updatingStockId === product.id
                              ? "Updating..."
                              : "Update Stock"}
                          </button>
                        </div>

                        <div className="rounded-lg border border-white/10 bg-[#10233B] p-3">
                          <label className="mb-2 block text-xs text-gray-400">
                            Low-stock alert threshold
                          </label>

                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={
                              thresholdInputs[product.id] ??
                              String(product.low_stock_threshold)
                            }
                            onChange={(event) =>
                              setThresholdInputs((current) => ({
                                ...current,
                                [product.id]: event.target.value,
                              }))
                            }
                            className="w-full rounded-lg border border-white/10 bg-[#071426] px-3 py-2 text-sm outline-none focus:border-[#D5A84B]"
                          />

                          <button
                            type="button"
                            onClick={() => updateThreshold(product.id)}
                            disabled={updatingThresholdId === product.id}
                            className="mt-2 w-full rounded-lg border border-white/15 px-3 py-2 text-xs font-medium hover:border-[#D5A84B] hover:text-[#D5A84B] disabled:opacity-50"
                          >
                            {updatingThresholdId === product.id
                              ? "Saving..."
                              : "Save Threshold"}
                          </button>
                        </div>

                      </div>

                    </div>

                  </article>
                );
              })}

            </div>
          )}

        </section>

        <section className="rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">

          <div className="mb-6">
            <h2 className="text-xl font-semibold">Stock Movement History</h2>
            <p className="mt-1 text-xs text-gray-400">
              Latest 100 recorded stock adjustments.
            </p>
          </div>

          {loading ? (
            <p className="py-8 text-center text-gray-400">
              Loading stock history...
            </p>
          ) : movements.length === 0 ? (
            <p className="py-8 text-center text-gray-400">
              No stock movements recorded yet.
            </p>
          ) : (
            <div className="space-y-3">

              {movements.map((movement) => (
                <div
                  key={movement.id}
                  className="flex flex-col gap-2 rounded-lg border border-white/10 bg-[#071426] p-4 sm:flex-row sm:items-center sm:justify-between"
                >

                  <div>
                    <p className="text-sm font-medium">
                      {productNames[movement.product_id] || "Unknown product"}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      {movement.movement_type.replaceAll("_", " ")}
                    </p>

                    {movement.note && (
                      <p className="mt-1 text-xs text-gray-500">
                        {movement.note}
                      </p>
                    )}
                  </div>

                  <div className="sm:text-right">
                    <p
                      className={`font-semibold ${
                        movement.quantity_change > 0
                          ? "text-green-300"
                          : "text-red-300"
                      }`}
                    >
                      {movement.quantity_change > 0 ? "+" : ""}
                      {movement.quantity_change} units
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {formatDate(movement.created_at)}
                    </p>
                  </div>

                </div>
              ))}

            </div>
          )}

        </section>

        <p className="mt-7 text-center text-xs text-gray-500">
          Pradeep Radio Electronics & Sasandi Enterprises
        </p>

      </div>
    </main>
  );
}
