"use client";

import Link from "next/link";
import StoreShell from "@/components/storefront/StoreShell";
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
    <StoreShell>

      <section className="sf-glow border-b border-gold/20 px-5 py-14 text-center sm:py-20">
        <h1 className="mt-4 sf-display text-3xl sm:text-4xl">
          Track Your Order
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-mist">
          Enter your order number and the phone number used when placing your
          order to check its latest status.
        </p>
      </section>

      <div className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
        {/* Search Form */}
        <section className="sf-card p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-semibold">Find Your Order</h2>
          <p className="mt-2 text-sm text-mist">
            Both details must match the original order.
          </p>

          <form onSubmit={handleSearch} className="mt-6 space-y-5">
            <div>
              <label htmlFor="orderNumber" className="mb-2 block text-sm font-medium">
                Order Number *
              </label>
              <input
                id="orderNumber"
                required
                value={orderNumber}
                onChange={(event) =>
                  setOrderNumber(event.target.value.toUpperCase())
                }
                placeholder="Example: PRE-8364DEB2BE"
                maxLength={14}
                className="sf-input uppercase placeholder:normal-case"
              />
            </div>

            <div>
              <label htmlFor="phone" className="mb-2 block text-sm font-medium">
                Phone Number *
              </label>
              <input
                id="phone"
                required
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Enter the phone number used for the order"
                className="sf-input"
              />
              <p className="mt-2 text-xs text-dim">
                You can enter your number with or without the Sri Lankan country code.
              </p>
            </div>

            {errorMessage && (
              <div role="alert" className="sf-notice sf-notice-bad p-4 text-sm text-bad">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="sf-btn sf-btn-gold w-full"
            >
              {loading ? "Checking Your Order..." : "Track Order"}
            </button>
          </form>
        </section>

        {/* Order Result */}
        {order && (
          <section className="mt-8 space-y-6">
            {/* Order Header */}
            <div className="sf-card p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <h2 className="mt-2 break-all text-2xl font-bold">
                    {order.order_number}
                  </h2>
                  <p className="mt-2 text-xs text-mist">
                    Placed on {formatDate(order.created_at)}
                  </p>
                </div>

                <span
                  className={`inline-flex w-fit px-4 py-2 text-xs font-bold ${
                    order.order_status === "delivered"
                      ? "bg-[rgba(134,217,168,0.12)] text-ok"
                      : order.order_status === "cancelled"
                        ? "bg-[rgba(255,167,156,0.12)] text-bad"
                        : order.order_status === "pending"
                          ? "bg-[rgba(240,198,116,0.12)] text-mist"
                          : "bg-[rgba(216,203,184,0.12)] text-info"
                  }`}
                >
                  {readable(order.order_status)}
                </span>
              </div>

              <div className="mt-6 grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-mist">Delivery Method</p>
                  <p className="mt-1 text-sm font-semibold">
                    {order.delivery_method === "pickup"
                      ? "Shop Pickup"
                      : "Islandwide Delivery"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-mist">Payment Method</p>
                  <p className="mt-1 text-sm font-semibold">
                    {order.payment_method
                      ? readable(order.payment_method)
                      : "Not selected"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-mist">Payment Status</p>
                  <p className="mt-1 text-sm font-semibold">
                    {readable(order.payment_status)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-mist">Last Updated</p>
                  <p className="mt-1 text-sm font-semibold">
                    {formatDate(order.updated_at)}
                  </p>
                </div>
              </div>
            </div>

            {/* Progress */}
            <div className="sf-card p-6 sm:p-8">
              <h2 className="text-lg font-semibold">Order Progress</h2>

              {order.order_status === "cancelled" ? (
                <div className="mt-5 sf-notice sf-notice-bad p-5">
                  <p className="font-semibold text-bad">
                    This order has been cancelled.
                  </p>
                  <p className="mt-2 text-sm leading-6 text-bad">
                    Please contact our shop if you need further information.
                  </p>
                </div>
              ) : (
                <div className="mt-7 space-y-6">
                  {progress.map((stage, index) => (
                    <div key={stage.label} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center text-sm font-bold ${
                            stage.completed
                              ? "bg-gold text-night"
                              : "border-2 border-line bg-panel text-dim"
                          }`}
                        >
                          {stage.completed ? "✓" : index + 1}
                        </div>

                        {index !== progress.length - 1 && (
                          <div
                            className={`mt-2 min-h-8 w-0.5 ${
                              stage.completed ? "bg-gold" : "bg-line"
                            }`}
                          />
                        )}
                      </div>

                      <div className="pb-3">
                        <p
                          className={`text-sm font-semibold ${
                            stage.current
                              ? "text-gold-light"
                              : stage.completed
                                ? "text-snow"
                                : "text-dim"
                          }`}
                        >
                          {stage.label}
                          {stage.current ? " · Current Status" : ""}
                        </p>
                        <p className="mt-1 text-xs text-mist">
                          {stage.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {order.order_status === "pending" && (
                <div className="mt-5 sf-notice p-4">
                  <p className="text-sm font-semibold text-warn">
                    Awaiting shop confirmation
                  </p>
                  <p className="mt-2 text-xs leading-5 text-mist">
                    Our team will review product availability and contact you.
                    Stock has not been reserved yet.
                  </p>
                </div>
              )}
            </div>

            {/* Order Items */}
            <div className="sf-card p-6 sm:p-8">
              <h2 className="text-lg font-semibold">Ordered Products</h2>

              <div className="mt-5 space-y-4">
                {order.items.map((item, index) => (
                  <div
                    key={`${item.product_sku ?? item.product_name}-${index}`}
                    className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        {item.product_name}
                      </p>
                      {item.product_sku && (
                        <p className="mt-1 text-xs text-mist">
                          SKU: {item.product_sku}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-mist">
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
                <div className="flex justify-between gap-4 text-mist">
                  <span>Subtotal</span>
                  <span>{formatPrice(Number(order.subtotal))}</span>
                </div>

                <div className="flex justify-between gap-4 text-mist">
                  <span>Delivery Fee</span>
                  <span>{formatPrice(Number(order.delivery_fee))}</span>
                </div>

                <div className="flex justify-between gap-4 border-t border-line pt-4 font-bold">
                  <span>Order Total</span>
                  <span className="text-xl text-snow">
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
              className="sf-btn sf-btn-line w-full"
            >
              Track Another Order
            </button>
          </section>
        )}

        <div className="mt-8 text-center">
          <Link
            href="/shop"
            className="text-sm font-semibold text-gold-light hover:underline"
          >
            Continue Shopping →
          </Link>
        </div>
      </div>

    </StoreShell>
  );
}
