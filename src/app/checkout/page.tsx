
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  clearCart,
  getCart,
  type CartItem,
} from "@/lib/cart";

type CheckoutSettings = {
  bank_transfer_enabled: boolean;
  cod_enabled: boolean;
  delivery_enabled: boolean;
  pickup_enabled: boolean;
  delivery_fee: number | string;
};

type DeliveryMethod = "delivery" | "pickup";
type PaymentMethod = "bank_transfer" | "cod";

type CompletedOrder = {
  order_id: string;
  order_number: string;
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  order_status: string;
};

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function CheckoutPage() {
  const router = useRouter();

  const [items, setItems] = useState<CartItem[]>([]);
  const [settings, setSettings] = useState<CheckoutSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  const [deliveryMethod, setDeliveryMethod] =
    useState<DeliveryMethod>("delivery");

  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("bank_transfer");

  const [customerNote, setCustomerNote] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [completedOrder, setCompletedOrder] =
    useState<CompletedOrder | null>(null);

  useEffect(() => {
    let active = true;

    async function initialiseCheckout() {
      setLoading(true);
      setItems(getCart());

      try {
        const response = await fetch("/api/checkout", {
          method: "GET",
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Could not load checkout settings.");
        }

        if (!active) return;

        const loaded = result.settings as CheckoutSettings;

        setSettings(loaded);

        if (!loaded.delivery_enabled && loaded.pickup_enabled) {
          setDeliveryMethod("pickup");
        }

        if (loaded.bank_transfer_enabled) {
          setPaymentMethod("bank_transfer");
        } else if (loaded.cod_enabled) {
          setPaymentMethod("cod");
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Could not prepare checkout."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialiseCheckout();

    return () => {
      active = false;
    };
  }, []);

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0
      ),
    [items]
  );

  const deliveryFee =
    settings && deliveryMethod === "delivery"
      ? Number(settings.delivery_fee)
      : 0;

  const estimatedTotal = subtotal + deliveryFee;

  const hasPaymentMethod =
    settings !== null &&
    (
      settings.bank_transfer_enabled ||
      settings.cod_enabled
    );

  async function handleCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");

    if (!items.length) {
      setErrorMessage("Your shopping cart is empty.");
      return;
    }

    if (!settings) {
      setErrorMessage("Checkout settings are unavailable.");
      return;
    }

    if (!hasPaymentMethod) {
      setErrorMessage("No payment methods are currently available.");
      return;
    }

    if (
      deliveryMethod === "delivery" &&
      (!settings.delivery_enabled || !address.trim() || !city.trim())
    ) {
      setErrorMessage("Please enter a valid delivery address and city.");
      return;
    }

    if (deliveryMethod === "pickup" && !settings.pickup_enabled) {
      setErrorMessage("Shop pickup is currently unavailable.");
      return;
    }

    if (
      (paymentMethod === "bank_transfer" && !settings.bank_transfer_enabled) ||
      (paymentMethod === "cod" && !settings.cod_enabled)
    ) {
      setErrorMessage("The selected payment method is unavailable.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          deliveryMethod,
          deliveryAddress: {
            address: address.trim(),
            city: city.trim(),
            postalCode: postalCode.trim(),
          },
          paymentMethod,
          customerNote: customerNote.trim(),
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Your order could not be placed.");
      }

      clearCart();
      setItems([]);

      setCompletedOrder(result.order as CompletedOrder);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F6F8]">
        <p className="text-sm text-gray-500">
          Preparing secure checkout...
        </p>
      </main>
    );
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
            href="/cart"
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:border-[#D5A84B]"
          >
            ← Back to Cart
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:py-14">

        {completedOrder ? (
          <section className="mx-auto max-w-2xl rounded-2xl border border-gray-200 bg-white p-7 text-center sm:p-10">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-3xl text-green-600">
              ✓
            </div>

            <p className="mt-6 text-sm font-semibold tracking-wider text-green-600">
              ORDER SUCCESSFULLY PLACED
            </p>

            <h2 className="mt-3 text-3xl font-bold">
              Thank You for Your Order!
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              Your order has been received. Our team will review it and
              confirm availability before reserving the stock.
            </p>

            <div className="mt-7 rounded-xl bg-[#10233B] p-6 text-white">
              <p className="text-xs text-gray-400">Your Order Number</p>

              <p className="mt-2 break-all text-2xl font-bold text-[#D5A84B]">
                {completedOrder.order_number}
              </p>

              <div className="mt-5 border-t border-white/10 pt-4 text-left">
                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-gray-400">Subtotal</span>
                  <span>{formatPrice(Number(completedOrder.subtotal))}</span>
                </div>

                <div className="mt-3 flex justify-between gap-4 text-sm">
                  <span className="text-gray-400">Delivery Fee</span>
                  <span>
                    {formatPrice(Number(completedOrder.delivery_fee))}
                  </span>
                </div>

                <div className="mt-4 flex justify-between gap-4 border-t border-white/10 pt-4">
                  <span className="font-semibold">Total</span>
                  <span className="text-lg font-bold text-[#D5A84B]">
                    {formatPrice(Number(completedOrder.total_amount))}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left">
              <p className="text-sm font-semibold text-amber-800">
                Order status: Pending Confirmation
              </p>

              <p className="mt-2 text-xs leading-5 text-amber-700">
                Your order is not yet confirmed and stock has not been
                reserved. Our team will contact you to confirm availability.
              </p>

              {paymentMethod === "bank_transfer" && (
                <p className="mt-2 text-xs leading-5 text-amber-700">
                  Please wait for order confirmation and payment instructions
                  before making a bank transfer.
                </p>
              )}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/track-order"
                className="flex-1 rounded-xl border border-[#D5A84B] px-6 py-3 text-sm font-semibold text-[#10233B] hover:bg-[#D5A84B]/10"
              >
                Track Your Order
              </Link>
              <Link
                href="/shop"
                className="flex-1 rounded-xl bg-[#D5A84B] px-6 py-3 text-sm font-semibold text-[#071426] hover:bg-[#E6BD68]"
              >
                Continue Shopping
              </Link>

              <button
                type="button"
                onClick={() => router.push("/")}
                className="flex-1 rounded-xl border border-gray-200 px-6 py-3 text-sm font-semibold hover:border-[#D5A84B]"
              >
                Back to Home
              </button>
            </div>

          </section>
        ) : (
          <>
            <div className="mb-8">
              <p className="text-sm font-semibold tracking-wider text-[#B58A36]">
                COMPLETE YOUR ORDER
              </p>

              <h2 className="mt-2 text-3xl font-bold">
                Checkout
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Enter your contact and delivery information.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            {items.length === 0 ? (
              <section className="rounded-2xl border border-gray-200 bg-white px-5 py-20 text-center">
                <div className="text-5xl">🛒</div>
                <h3 className="mt-5 text-xl font-bold">
                  Your Cart is Empty
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Add products before proceeding to checkout.
                </p>

                <Link
                  href="/shop"
                  className="mt-6 inline-flex rounded-xl bg-[#10233B] px-7 py-3 text-sm font-semibold text-white"
                >
                  Browse Products
                </Link>
              </section>
            ) : (
              <form onSubmit={handleCheckout}>
                <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">

                  {/* Customer Form */}
                  <div className="space-y-7">

                    <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">
                      <h3 className="text-lg font-semibold">
                        Contact Information
                      </h3>

                      <div className="mt-5 grid gap-5 sm:grid-cols-2">

                        <div className="sm:col-span-2">
                          <label className="mb-2 block text-sm font-medium">
                            Full Name *
                          </label>

                          <input
                            required
                            maxLength={120}
                            value={customerName}
                            onChange={(event) => setCustomerName(event.target.value)}
                            placeholder="Enter your full name"
                            className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#D5A84B]"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-medium">
                            Mobile Number *
                          </label>

                          <input
                            required
                            type="tel"
                            value={customerPhone}
                            onChange={(event) => setCustomerPhone(event.target.value)}
                            placeholder="07XXXXXXXX"
                            className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#D5A84B]"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-medium">
                            Email Address
                          </label>

                          <input
                            type="email"
                            maxLength={254}
                            value={customerEmail}
                            onChange={(event) => setCustomerEmail(event.target.value)}
                            placeholder="Optional"
                            className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#D5A84B]"
                          />
                        </div>

                      </div>
                    </section>

                    <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">
                      <h3 className="text-lg font-semibold">
                        Delivery Method
                      </h3>

                      <div className="mt-5 grid gap-3 sm:grid-cols-2">

                        {settings?.delivery_enabled && (
                          <label
                            className={`cursor-pointer rounded-xl border p-4 transition ${deliveryMethod === "delivery"
                                ? "border-[#D5A84B] bg-[#D5A84B]/5"
                                : "border-gray-200 hover:border-gray-300"
                              }`}
                          >
                            <input
                              type="radio"
                              name="deliveryMethod"
                              value="delivery"
                              checked={deliveryMethod === "delivery"}
                              onChange={() => setDeliveryMethod("delivery")}
                              className="mr-2 accent-[#D5A84B]"
                            />

                            <span className="font-semibold text-sm">
                              Islandwide Delivery
                            </span>

                            <p className="mt-2 text-xs text-gray-500">
                              Delivery fee: {formatPrice(Number(settings.delivery_fee))}
                            </p>
                          </label>
                        )}

                        {settings?.pickup_enabled && (
                          <label
                            className={`cursor-pointer rounded-xl border p-4 transition ${deliveryMethod === "pickup"
                                ? "border-[#D5A84B] bg-[#D5A84B]/5"
                                : "border-gray-200 hover:border-gray-300"
                              }`}
                          >
                            <input
                              type="radio"
                              name="deliveryMethod"
                              value="pickup"
                              checked={deliveryMethod === "pickup"}
                              onChange={() => setDeliveryMethod("pickup")}
                              className="mr-2 accent-[#D5A84B]"
                            />

                            <span className="font-semibold text-sm">
                              Shop Pickup
                            </span>

                            <p className="mt-2 text-xs text-gray-500">
                              Collect from our Ratnapura shop.
                            </p>
                          </label>
                        )}

                      </div>

                      {deliveryMethod === "delivery" && (
                        <div className="mt-5 grid gap-4">

                          <div>
                            <label className="mb-2 block text-sm font-medium">
                              Street Address *
                            </label>

                            <textarea
                              required
                              maxLength={300}
                              rows={3}
                              value={address}
                              onChange={(event) => setAddress(event.target.value)}
                              placeholder="House number, street and address"
                              className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#D5A84B]"
                            />
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className="mb-2 block text-sm font-medium">
                                City / Town *
                              </label>

                              <input
                                required
                                maxLength={100}
                                value={city}
                                onChange={(event) => setCity(event.target.value)}
                                placeholder="Your city or town"
                                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#D5A84B]"
                              />
                            </div>

                            <div>
                              <label className="mb-2 block text-sm font-medium">
                                Postal Code
                              </label>

                              <input
                                maxLength={20}
                                value={postalCode}
                                onChange={(event) => setPostalCode(event.target.value)}
                                placeholder="Optional"
                                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#D5A84B]"
                              />
                            </div>
                          </div>

                        </div>
                      )}

                      {deliveryMethod === "pickup" && (
                        <div className="mt-5 rounded-xl bg-gray-50 p-4">
                          <p className="text-sm font-semibold">
                            Shop Collection
                          </p>

                          <p className="mt-2 text-sm leading-6 text-gray-500">
                            Pradeep Radio Electronics & Sasandi Enterprises
                            <br />
                            209, Goodshed Road,
                            <br />
                            Ratnapura, Sri Lanka.
                          </p>
                        </div>
                      )}

                    </section>

                    <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">
                      <h3 className="text-lg font-semibold">
                        Payment Method
                      </h3>

                      <div className="mt-5 space-y-3">

                        {settings?.bank_transfer_enabled && (
                          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-4 hover:border-[#D5A84B]">
                            <input
                              type="radio"
                              name="paymentMethod"
                              checked={paymentMethod === "bank_transfer"}
                              onChange={() => setPaymentMethod("bank_transfer")}
                              className="mt-1 accent-[#D5A84B]"
                            />

                            <div>
                              <p className="text-sm font-semibold">
                                Bank Transfer
                              </p>

                              <p className="mt-1 text-xs leading-5 text-gray-500">
                                Order confirmation and bank payment instructions
                                will be provided by our shop.
                              </p>
                            </div>
                          </label>
                        )}

                        {settings?.cod_enabled && (
                          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-4 hover:border-[#D5A84B]">
                            <input
                              type="radio"
                              name="paymentMethod"
                              checked={paymentMethod === "cod"}
                              onChange={() => setPaymentMethod("cod")}
                              className="mt-1 accent-[#D5A84B]"
                            />

                            <div>
                              <p className="text-sm font-semibold">
                                Cash on Delivery
                              </p>

                              <p className="mt-1 text-xs text-gray-500">
                                Pay when your order is delivered.
                              </p>
                            </div>
                          </label>
                        )}

                        {!hasPaymentMethod && (
                          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                            Online checkout is temporarily unavailable.
                            Please contact our shop.
                          </p>
                        )}

                      </div>
                    </section>

                    <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">
                      <label className="mb-2 block text-sm font-semibold">
                        Order Note (Optional)
                      </label>

                      <textarea
                        rows={3}
                        maxLength={500}
                        value={customerNote}
                        onChange={(event) => setCustomerNote(event.target.value)}
                        placeholder="Additional delivery or order instructions..."
                        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#D5A84B]"
                      />
                    </section>

                  </div>

                  {/* Order Summary */}
                  <aside className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7 lg:sticky lg:top-6">

                    <h3 className="text-lg font-semibold">
                      Order Summary
                    </h3>

                    <div className="mt-5 space-y-4">
                      {items.map((item) => (
                        <div
                          key={item.productId}
                          className="flex items-start gap-3"
                        >
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-50">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="h-full w-full object-contain p-1"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-2xl">
                                📦
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-sm font-medium">
                              {item.name}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Quantity: {item.quantity}
                            </p>
                          </div>

                          <p className="shrink-0 text-sm font-semibold">
                            {formatPrice(item.unitPrice * item.quantity)}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6 space-y-3 border-t border-gray-100 pt-5 text-sm">

                      <div className="flex justify-between gap-4 text-gray-500">
                        <span>Subtotal</span>
                        <span>{formatPrice(subtotal)}</span>
                      </div>

                      <div className="flex justify-between gap-4 text-gray-500">
                        <span>Delivery</span>
                        <span>{formatPrice(deliveryFee)}</span>
                      </div>

                      <div className="flex justify-between gap-4 border-t border-gray-100 pt-4 font-bold">
                        <span>Total</span>
                        <span className="text-xl text-[#10233B]">
                          {formatPrice(estimatedTotal)}
                        </span>
                      </div>

                    </div>

                    <p className="mt-5 text-xs leading-5 text-gray-500">
                      Final prices, settings and stock are verified securely
                      on the server before the order is created.
                    </p>

                    <button
                      type="submit"
                      disabled={
                        submitting ||
                        items.length === 0 ||
                        !hasPaymentMethod
                      }
                      className="mt-6 w-full rounded-xl bg-[#D5A84B] px-6 py-4 text-sm font-bold text-[#071426] transition hover:bg-[#E6BD68] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitting ? "Placing Your Order..." : "Place Order"}
                    </button>

                    <p className="mt-3 text-center text-xs text-gray-400">
                      Your order will remain pending until confirmed by our shop.
                    </p>

                  </aside>

                </div>
              </form>
            )}
          </>
        )}

      </div>

      <footer className="bg-[#071426] px-5 py-8 text-center text-xs text-gray-500">
        © 2026 Pradeep Radio Electronics & Sasandi Enterprises.
        All rights reserved.
      </footer>

    </main>
  );
}
