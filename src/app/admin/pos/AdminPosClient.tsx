"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import ReceiptDocument, { type ReceiptData } from "@/components/ReceiptDocument";

type PosProduct = {
  id: string;
  name: string;
  sku: string | null;
  price: number | string | null;
  pricing_mode: "fixed" | "inquiry";
  is_active: boolean;
};

type CartEntry = {
  product: PosProduct;
  quantity: number;
};

function formatLKR(value: number) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function AdminPosClient() {
  const [products, setProducts] = useState<PosProduct[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartEntry[]>([]);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [cashReceivedInput, setCashReceivedInput] = useState("");
  const [paperWidth, setPaperWidth] = useState<"80mm" | "A4">("80mm");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [completedReceipt, setCompletedReceipt] = useState<ReceiptData | null>(
    null
  );
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("products")
        .select("id, name, sku, price, pricing_mode, is_active")
        .eq("is_active", true)
        .eq("pricing_mode", "fixed")
        .order("name", { ascending: true });

      if (error) throw error;
      setProducts((data ?? []) as PosProduct[]);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not load products."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.sku ?? "").toLowerCase().includes(q)
    );
  }, [products, search]);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, entry) => {
      const unit = Number(entry.product.price ?? 0);
      return sum + unit * entry.quantity;
    }, 0);
  }, [cart]);

  const cashReceived = Number(cashReceivedInput);
  const hasValidCash =
    cashReceivedInput.trim() !== "" && Number.isFinite(cashReceived);
  const balance = hasValidCash ? cashReceived - subtotal : 0;
  const isCashEnough = hasValidCash && cashReceived >= subtotal && subtotal > 0;

  function addToCart(product: PosProduct) {
    setErrorMessage("");
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function updateQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) =>
          c.product.id === productId
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((c) => c.product.id !== productId));
  }

  function clearPos() {
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setCashReceivedInput("");
    setSuccessMessage("");
    setErrorMessage("");
  }

  async function handleCompleteSale() {
    setErrorMessage("");
    setSuccessMessage("");

    if (cart.length === 0) {
      setErrorMessage("Add at least one item to the bill.");
      return;
    }
    if (!isCashEnough) {
      setErrorMessage("Cash received must be equal to or greater than total.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/pos/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim() || "Walk-in Customer",
          customerPhone: customerPhone.trim() || null,
          cashReceived,
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "Could not complete POS sale.");
      }

      const order = result.order;
      const receipt: ReceiptData = {
        mode: "pos",
        orderNumber: order.order_number,
        date: order.created_at || new Date().toISOString(),
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        deliveryMethod: "pickup",
        items: order.items,
        subtotal: Number(order.subtotal),
        deliveryFee: 0,
        totalAmount: Number(order.total_amount),
        cashReceived: Number(order.cash_received),
        balance: Number(order.balance),
      };

      setCompletedReceipt(receipt);
      setShowPreviewModal(true);
      setSuccessMessage(
        `Sale completed (${order.order_number}). Balance: ${formatLKR(Number(order.balance))}`
      );

      // Reset cart & cash for next walk-in customer, refresh product list
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setCashReceivedInput("");
      await loadProducts();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to complete sale."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handlePrintReceipt() {
    window.print();
  }

  async function handleDownloadPdf() {
    if (!completedReceipt) return;
    setDownloadingPdf(true);
    setErrorMessage("");
    try {
      const element = document.getElementById("pos-receipt-preview");
      if (!element) throw new Error("Receipt preview not found.");

      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);

      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: "#ffffff",
      });
      const imgData = canvas.toDataURL("image/png");

      const pdf =
        paperWidth === "80mm"
          ? new jsPDF({
              orientation: "portrait",
              unit: "mm",
              format: [80, Math.max(120, (canvas.height * 80) / canvas.width)],
            })
          : new jsPDF({
              orientation: "portrait",
              unit: "mm",
              format: "a4",
            });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = (canvas.height * pageWidth) / canvas.width;
      pdf.addImage(imgData, "PNG", 0, 0, pageWidth, pageHeight);
      pdf.save(`${completedReceipt.orderNumber}-receipt.pdf`);
    } catch {
      window.print();
    } finally {
      setDownloadingPdf(false);
    }
  }

  const draftReceipt: ReceiptData = useMemo(
    () => ({
      mode: "pos",
      orderNumber: "DRAFT-PREVIEW",
      date: new Date().toISOString(),
      customerName: customerName.trim() || "Walk-in Customer",
      customerPhone: customerPhone.trim() || null,
      deliveryMethod: "pickup",
      items: cart.map((c) => {
        const unit = Number(c.product.price ?? 0);
        return {
          name: c.product.name,
          sku: c.product.sku,
          quantity: c.quantity,
          unitPrice: unit,
          lineTotal: unit * c.quantity,
        };
      }),
      subtotal,
      deliveryFee: 0,
      totalAmount: subtotal,
      cashReceived: hasValidCash ? cashReceived : 0,
      balance: hasValidCash ? balance : 0,
    }),
    [cart, customerName, customerPhone, subtotal, hasValidCash, cashReceived, balance]
  );

  const activeReceipt = completedReceipt ?? draftReceipt;

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-6 text-white sm:px-6 lg:px-8">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #pos-print-portal,
          #pos-print-portal * {
            visibility: visible !important;
          }
          #pos-print-portal {
            position: fixed !important;
            inset: 0 !important;
            background: #ffffff !important;
            display: flex !important;
            justify-content: center !important;
            align-items: flex-start !important;
            padding: 0 !important;
            z-index: 99999 !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-7xl print:hidden">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <a
              href="/admin"
              className="text-sm text-[#D5A84B] hover:underline"
            >
              ← Back to Dashboard
            </a>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
              Counter POS Billing
            </h1>
            <p className="mt-1 text-xs text-gray-400">
              Pradeep Radio Electronics &amp; Sasandi Enterprises · Shared Supabase Stock
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={paperWidth}
              onChange={(e) => setPaperWidth(e.target.value as "80mm" | "A4")}
              className="rounded-lg border border-white/15 bg-[#10233B] px-3 py-2 text-xs text-white outline-none focus:border-[#D5A84B]"
            >
              <option value="80mm">80mm Thermal</option>
              <option value="A4">A4 Sheet</option>
            </select>

            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              disabled={!completedReceipt && cart.length === 0}
              className="rounded-lg border border-[#D5A84B]/50 px-4 py-2 text-xs font-semibold text-[#D5A84B] hover:bg-[#D5A84B]/10 disabled:opacity-40"
            >
              Preview Bill
            </button>

            <button
              type="button"
              onClick={clearPos}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs text-gray-300 hover:border-red-400 hover:text-red-300"
            >
              Clear
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-300">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-500/30 bg-green-500/10 p-3.5 text-sm text-green-300">
            <span>{successMessage}</span>
            {completedReceipt && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(true)}
                  className="rounded-md bg-green-500/20 px-3 py-1 text-xs font-semibold text-green-200 hover:bg-green-500/30"
                >
                  Open Receipt
                </button>
                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="rounded-md bg-[#D5A84B] px-3 py-1 text-xs font-bold text-[#071426]"
                >
                  Print Now
                </button>
              </div>
            )}
          </div>
        )}

        {/* Main POS Grid */}
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          {/* Left: Product Search & List */}
          <section className="rounded-2xl border border-white/10 bg-[#10233B] p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Products</h2>
              <span className="text-xs text-gray-400">
                {filteredProducts.length} items
              </span>
            </div>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name or SKU..."
              className="mb-4 w-full rounded-xl border border-white/10 bg-[#071426] px-4 py-3 text-sm outline-none focus:border-[#D5A84B]"
            />

            {loading ? (
              <p className="py-12 text-center text-sm text-gray-400">
                Loading products...
              </p>
            ) : filteredProducts.length === 0 ? (
              <p className="py-12 text-center text-sm text-gray-400">
                No matching products found.
              </p>
            ) : (
              <div className="grid max-h-[560px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addToCart(product)}
                    className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#071426] p-3.5 text-left transition hover:border-[#D5A84B]"
                  >
                    <div>
                      <p className="line-clamp-2 text-sm font-semibold text-white">
                        {product.name}
                      </p>
                      <p className="mt-1 text-[11px] text-gray-400">
                        {product.sku ? `SKU: ${product.sku}` : "No SKU"}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-sm font-bold text-[#D5A84B]">
                        {formatLKR(Number(product.price ?? 0))}
                      </span>
                      <span className="rounded-md bg-[#D5A84B]/15 px-2 py-0.5 text-[11px] font-semibold text-[#D5A84B]">
                        + Add
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Right: Cart & Cash Checkout */}
          <aside className="space-y-5 rounded-2xl border border-white/10 bg-[#10233B] p-4 sm:p-5 lg:sticky lg:top-5 lg:self-start">
            <h2 className="text-lg font-semibold">Current Bill</h2>

            {/* Optional Customer Info */}
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name (optional)"
                className="rounded-lg border border-white/10 bg-[#071426] px-3 py-2.5 text-xs outline-none focus:border-[#D5A84B]"
              />
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="rounded-lg border border-white/10 bg-[#071426] px-3 py-2.5 text-xs outline-none focus:border-[#D5A84B]"
              />
            </div>

            {/* Cart Items */}
            {cart.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 py-8 text-center text-xs text-gray-400">
                Click any product on the left to add it to the bill.
              </div>
            ) : (
              <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {cart.map((entry) => {
                  const unit = Number(entry.product.price ?? 0);
                  return (
                    <div
                      key={entry.product.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#071426] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">
                          {entry.product.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-gray-400">
                          {formatLKR(unit)} each
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQty(entry.product.id, -1)}
                          className="h-7 w-7 rounded bg-white/10 text-sm font-bold hover:bg-white/20"
                        >
                          -
                        </button>
                        <span className="w-6 text-center text-xs font-bold">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(entry.product.id, 1)}
                          className="h-7 w-7 rounded bg-white/10 text-sm font-bold hover:bg-white/20"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-xs font-bold text-[#D5A84B]">
                          {formatLKR(unit * entry.quantity)}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeFromCart(entry.product.id)}
                          className="text-[10px] text-red-300 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Totals & Cash Calculation */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-300">Total Amount</span>
                <span className="text-xl font-bold text-[#D5A84B]">
                  {formatLKR(subtotal)}
                </span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-300">
                  Cash Received (LKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={cashReceivedInput}
                  onChange={(e) => setCashReceivedInput(e.target.value)}
                  placeholder="Enter cash given by customer"
                  className="w-full rounded-xl border border-white/15 bg-[#071426] px-4 py-3 text-base font-semibold text-white outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#071426] px-4 py-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                  Balance
                </span>
                <span
                  className={`text-lg font-extrabold ${
                    !hasValidCash
                      ? "text-gray-400"
                      : balance < 0
                        ? "text-red-400"
                        : "text-green-400"
                  }`}
                >
                  {hasValidCash ? formatLKR(balance) : formatLKR(0)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting || cart.length === 0 || !isCashEnough}
              onClick={handleCompleteSale}
              className="w-full rounded-xl bg-[#D5A84B] px-5 py-3.5 text-sm font-bold text-[#071426] transition hover:bg-[#E6BD68] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {submitting ? "Processing Sale..." : "Complete Sale & Preview Bill"}
            </button>
          </aside>
        </div>
      </div>

      {/* Preview Modal + Print Portal */}
      {showPreviewModal && (
        <div
          id="pos-print-portal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/15 bg-[#10233B] p-5 text-white shadow-2xl print:max-h-none print:w-auto print:overflow-visible print:border-0 print:bg-transparent print:p-0 print:shadow-none">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
              <div>
                <h3 className="text-base font-bold">
                  {completedReceipt
                    ? `Receipt — ${completedReceipt.orderNumber}`
                    : "Draft Bill Preview"}
                </h3>
                <p className="text-xs text-gray-400">
                  Format: {paperWidth}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="rounded-lg bg-[#D5A84B] px-3.5 py-2 text-xs font-bold text-[#071426] hover:bg-[#E6BD68]"
                >
                  Print
                </button>
                <button
                  type="button"
                  disabled={!completedReceipt || downloadingPdf}
                  onClick={handleDownloadPdf}
                  className="rounded-lg border border-[#D5A84B] px-3.5 py-2 text-xs font-semibold text-[#D5A84B] hover:bg-[#D5A84B]/10 disabled:opacity-40"
                >
                  {downloadingPdf ? "Generating PDF..." : "Download PDF"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="rounded-lg border border-white/20 px-3 py-2 text-xs text-gray-200 hover:bg-white/10"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-gray-100 p-4 print:bg-transparent print:p-0">
              <ReceiptDocument
                id="pos-receipt-preview"
                receipt={activeReceipt}
                paperWidth={paperWidth}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}