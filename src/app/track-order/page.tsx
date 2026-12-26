"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

type OrderItem = {
  product_name: string;
  product_sku: string | null;
  quantity: number;
  unit_price: number | string;
  line_total: number | string;
};

type TrackedOrder = {
  order_number: string;
  order_status: string;
  delivery_method: "delivery" | "pickup";
  payment_method: string | null;
  payment_status: string;
  subtotal: number | string;
  delivery_fee: number | string;
  total_amount: number | string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
};

type ProgressStage = {
  label: string;
  description: string;
  completed: boolean;
  current: boolean;
};

function formatPrice(value: number | string) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Colombo",
  }).format(new Date(value));
}

function readable(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );
}

function getProgress(order: TrackedOrder): ProgressStage[] {
  if (order.order_status === "cancelled") {
    return [
      {
        label: "Order Placed",
        description: "Order received",
        completed: true,
        current: false,
      },
      {
        label: "Order Cancelled",
        description: "This order was cancelled",
        completed: true,
        current: true,
      },
    ];
  }

  const stages = [
    { label: "Order Placed", description: "Your order was received" },
    { label: "Confirmed", description: "Order availability confirmed" },
    { label: "Processing", description: "Your order is being prepared" },
    {
      label: order.delivery_method === "pickup" ? "Ready for Pickup" : "Shipped",
      description:
        order.delivery_method === "pickup"
          ? "Your order is ready at the shop"
          : "Your order has been dispatched",
    },
    { label: "Delivered", description: "Order completed" },
  ];

  let activeIndex = 0;

  if (order.order_status === "confirmed") activeIndex = 1;
  if (order.order_status === "processing") activeIndex = 2;

  if (
    order.order_status === "shipped" ||
    order.order_status === "ready_for_pickup"
  ) {
    activeIndex = 3;
  }

  if (order.order_status === "delivered") activeIndex = 4;

  return stages.map((stage, index) => ({
    ...stage,
    completed: index <= activeIndex,
    current: index === activeIndex,
  }));
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");

  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setOrder(null);
    setErrorMessage("");

    try {
      const response = await fetch("/api/order-tracking", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          phone: phone.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not find your order.");
      }

      setOrder(result.order as TrackedOrder);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const progress = order ? getProgress(order) : [];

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
            className="shrink-0 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium hover:border-[#D5A84B]"
          >
            Shop
          </Link>
        </div>
      </header>

      <section className="bg-[#10233B] px-5 py-12 text-center text-white sm:py-16">
        <p className="text-sm font-semibold tracking-[0.2em] text-[#D5A84B]">
          ORDER SUPPORT
        </p>
        <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
          Track Your Order
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-300">
          Enter your order number and the phone number used when placing your
          order to check its latest status.
        </p>
      </section>

      <div className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
        {/* Search Form */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <h3 className="text-xl font-semibold">Find Your Order</h3>
          <p className="mt-2 text-sm text-gray-500">
            Both details must match the original order.
          </p>

          <form onSubmit={handleSearch} className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Order Number *
              </label>
              <input
                required
                value={orderNumber}
                onChange={(event) =>
                  setOrderNumber(event.target.value.toUpperCase())
                }
                placeholder="Example: PRE-8364DEB2BE"
                maxLength={14}
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm uppercase outline-none focus:border-[#D5A84B] focus:ring-2 focus:ring-[#D5A84B]/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Phone Number *
              </label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Enter the phone number used for the order"
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#D5A84B] focus:ring-2 focus:ring-[#D5A84B]/20"
              />
              <p className="mt-2 text-xs text-gray-400">
                You can enter your number with or without the Sri Lankan country code.
              </p>
            </div>

            {errorMessage && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#D5A84B] px-6 py-4 text-sm font-bold text-[#071426] transition hover:bg-[#E6BD68] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Checking Your Order..." : "Track Order"}
            </button>
          </form>
        </section>

        {/* Order Result */}
        {order && (
          <section className="mt-8 space-y-6">
            {/* Order Header */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-[#B58A36]">
                    ORDER INFORMATION
                  </p>
                  <h3 className="mt-2 break-all text-2xl font-bold">
                    {order.order_number}
                  </h3>
                  <p className="mt-2 text-xs text-gray-500">
                    Placed on {formatDate(order.created_at)}
                  </p>
                </div>

                <span
                  className={`inline-flex w-fit rounded-full px-4 py-2 text-xs font-bold ${
                    order.order_status === "delivered"
                      ? "bg-green-50 text-green-700"
                      : order.order_status === "cancelled"
                        ? "bg-red-50 text-red-700"
                        : order.order_status === "pending"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-blue-50 text-blue-700"
                  }`}
                >
                  {readable(order.order_status)}
                </span>
              </div>

              <div className="mt-6 grid gap-4 border-t border-gray-100 pt-6 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Delivery Method</p>
                  <p className="mt-1 text-sm font-semibold">
                    {order.delivery_method === "pickup"
                      ? "Shop Pickup"
                      : "Islandwide Delivery"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Payment Method</p>
                  <p className="mt-1 text-sm font-semibold">
                    {order.payment_method
                      ? readable(order.payment_method)
                      : "Not selected"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Payment Status</p>
                  <p className="mt-1 text-sm font-semibold">
                    {readable(order.payment_status)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Last Updated</p>
                  <p className="mt-1 text-sm font-semibold">
                    {formatDate(order.updated_at)}
                  </p>
                </div>
              </div>
            </div>

            {/* Progress */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
              <h3 className="text-lg font-semibold">Order Progress</h3>

              {order.order_status === "cancelled" ? (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-5">
                  <p className="font-semibold text-red-700">
                    This order has been cancelled.
                  </p>
                  <p className="mt-2 text-sm leading-6 text-red-600">
                    Please contact our shop if you need further information.
                  </p>
                </div>
              ) : (
                <div className="mt-7 space-y-6">
                  {progress.map((stage, index) => (
                    <div key={stage.label} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                            stage.completed
                              ? "bg-[#D5A84B] text-[#071426]"
                              : "border-2 border-gray-200 bg-white text-gray-400"
                          }`}
                        >
                          {stage.completed ? "✓" : index + 1}
                        </div>

                        {index !== progress.length - 1 && (
                          <div
                            className={`mt-2 min-h-8 w-0.5 ${
                              stage.completed ? "bg-[#D5A84B]" : "bg-gray-200"
                            }`}
                          />
                        )}
                      </div>

                      <div className="pb-3">
                        <p
                          className={`text-sm font-semibold ${
                            stage.current
                              ? "text-[#B58A36]"
                              : stage.completed
                                ? "text-[#10233B]"
                                : "text-gray-400"
                          }`}
                        >
                          {stage.label}
                          {stage.current ? " · Current Status" : ""}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {stage.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {order.order_status === "pending" && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-semibold text-amber-800">
                    Awaiting shop confirmation
                  </p>
                  <p className="mt-2 text-xs leading-5 text-amber-700">
                    Our team will review product availability and contact you.
                    Stock has not been reserved yet.
                  </p>
                </div>
              )}
            </div>

            {/* Order Items */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
              <h3 className="text-lg font-semibold">Ordered Products</h3>

              <div className="mt-5 space-y-4">
                {order.items.map((item, index) => (
                  <div
                    key={`${item.product_sku ?? item.product_name}-${index}`}
                    className="flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        {item.product_name}
                      </p>
                      {item.product_sku && (
                        <p className="mt-1 text-xs text-gray-500">
                          SKU: {item.product_sku}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-gray-500">
                        Quantity: {item.quantity} × {formatPrice(Number(item.unit_price))}
                      </p>
                    </div>

                    <p className="font-semibold">
                      {formatPrice(Number(item.line_total))}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between gap-4 text-gray-500">
                  <span>Subtotal</span>
                  <span>{formatPrice(Number(order.subtotal))}</span>
                </div>

                <div className="flex justify-between gap-4 text-gray-500">
                  <span>Delivery Fee</span>
                  <span>{formatPrice(Number(order.delivery_fee))}</span>
                </div>

                <div className="flex justify-between gap-4 border-t border-gray-100 pt-4 font-bold">
                  <span>Order Total</span>
                  <span className="text-xl text-[#10233B]">
                    {formatPrice(Number(order.total_amount))}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setOrder(null);
                setErrorMessage("");
              }}
              className="w-full rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold hover:border-[#D5A84B]"
            >
              Track Another Order
            </button>
          </section>
        )}

        <div className="mt-8 text-center">
          <Link
            href="/shop"
            className="text-sm font-semibold text-[#B58A36] hover:underline"
          >
            Continue Shopping →
          </Link>
        </div>
      </div>

      <footer className="bg-[#071426] px-5 py-8 text-center text-xs text-gray-500">
        © 2026 Pradeep Radio Electronics & Sasandi Enterprises.
        All rights reserved.
      </footer>
    </main>
  );
}
