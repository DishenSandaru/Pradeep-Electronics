"use client";

import Link from "next/link";
import Icon from "@/components/storefront/Icon";
import StoreImage from "@/components/storefront/StoreImage";
import StoreShell from "@/components/storefront/StoreShell";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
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

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/account/login?next=/checkout");
        return;
      }

      if (active && user.email) {
        setCustomerEmail((prev) => prev || user.email || "");
      }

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
  }, [router]);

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

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/account/login?next=/checkout");
      return;
    }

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

      if (response.status === 401) {
        router.replace("/account/login?next=/checkout");
        return;
      }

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
      <StoreShell>
        <div role="status" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-sm text-mist">
            Preparing secure checkout...
          </p>
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]" aria-hidden="true">
            <div className="sf-skeleton h-96" />
            <div className="sf-skeleton h-72" />
          </div>
        </div>
      </StoreShell>
    );
  }

  return (
    <StoreShell>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">

        {completedOrder ? (
          <section className="mx-auto max-w-2xl sf-card p-7 text-center sm:p-10">

            <div className="mx-auto flex h-16 w-16 items-center justify-center bg-[rgba(134,217,168,0.12)] text-3xl text-ok">
              ✓
            </div>

            <p className="mt-6 text-sm font-semibold text-ok">
              Order successfully placed
            </p>

            <h1 className="mt-3 sf-display text-3xl">
              Thank You for Your Order!
            </h1>

            <p className="mt-3 text-sm leading-6 text-mist">
              Your order has been received. Our team will review it and
              confirm availability before reserving the stock.
            </p>

            <div className="mt-7 bg-deep p-6">
              <p className="text-xs text-dim">Your Order Number</p>

              <p className="mt-2 break-all text-2xl font-bold text-gold-light">
                {completedOrder.order_number}
              </p>

              <div className="mt-5 border-t border-line pt-4 text-left">
                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-dim">Subtotal</span>
                  <span>{formatPrice(Number(completedOrder.subtotal))}</span>
                </div>

                <div className="mt-3 flex justify-between gap-4 text-sm">
                  <span className="text-dim">Delivery Fee</span>
                  <span>
                    {formatPrice(Number(completedOrder.delivery_fee))}
                  </span>
                </div>

                <div className="mt-4 flex justify-between gap-4 border-t border-line pt-4">
                  <span className="font-semibold">Total</span>
                  <span className="text-lg font-bold text-gold-light">
                    {formatPrice(Number(completedOrder.total_amount))}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 sf-notice p-4 text-left">
              <p className="text-sm font-semibold text-warn">
                Order status: Pending Confirmation
              </p>

              <p className="mt-2 text-xs leading-5 text-mist">
                Your order is not yet confirmed and stock has not been
                reserved. Our team will contact you to confirm availability.
              </p>

              {paymentMethod === "bank_transfer" && (
                <p className="mt-2 text-xs leading-5 text-mist">
                  Please wait for order confirmation and payment instructions
                  before making a bank transfer.
                </p>
              )}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/track-order"
                className="sf-btn sf-btn-line flex-1"
              >
                Track Your Order
              </Link>
              <Link
                href="/shop"
                className="sf-btn sf-btn-gold flex-1"
              >
                Continue Shopping
              </Link>

              <button
                type="button"
                onClick={() => router.push("/")}
                className="sf-btn sf-btn-line flex-1"
              >
                Back to Home
              </button>
            </div>

          </section>
        ) : (
          <>
            <div className="mb-8">
              <h1 className="sf-display text-3xl">
                Checkout
              </h1>

              <p className="mt-2 text-sm text-mist">
                Enter your contact and delivery information.
              </p>
            </div>

            {errorMessage && (
              <div role="alert" className="mb-6 sf-notice sf-notice-bad p-4 text-sm text-bad">
                {errorMessage}
              </div>
            )}

            {items.length === 0 ? (
              <section className="sf-card px-5 py-20 text-center">
                <Icon name="cart" className="mx-auto h-12 w-12 text-dim" />
                <h2 className="mt-5 text-xl font-bold">
                  Your Cart is Empty
                </h2>
                <p className="mt-2 text-sm text-mist">
                  Add products before proceeding to checkout.
                </p>

                <Link
                  href="/shop"
                  className="sf-btn sf-btn-gold mt-6"
                >
                  Browse Products
                </Link>
              </section>
            ) : (
              <form onSubmit={handleCheckout}>
                <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">

                  {/* Customer Form */}
                  <div className="space-y-7">

                    <section className="sf-card p-5 sm:p-7">
                      <h2 className="text-lg font-semibold">
                        Contact Information
                      </h2>

                      <div className="mt-5 grid gap-5 sm:grid-cols-2">

                        <div className="sm:col-span-2">
                          <label htmlFor="customerName" className="mb-2 block text-sm font-medium">
                            Full Name *
                          </label>

                          <input
                            id="customerName"
                            autoComplete="name"
                            required
                            maxLength={120}
                            value={customerName}
                            onChange={(event) => setCustomerName(event.target.value)}
                            placeholder="Enter your full name"
                            className="sf-input"
                          />
                        </div>

                        <div>
                          <label htmlFor="customerPhone" className="mb-2 block text-sm font-medium">
                            Mobile Number *
                          </label>

                          <input
                            id="customerPhone"
                            autoComplete="tel"
                            required
                            type="tel"
                            value={customerPhone}
                            onChange={(event) => setCustomerPhone(event.target.value)}
                            placeholder="07XXXXXXXX"
                            className="sf-input"
                          />
                        </div>

                        <div>
                          <label htmlFor="customerEmail" className="mb-2 block text-sm font-medium">
                            Email Address
                          </label>

                          <input
                            id="customerEmail"
                            autoComplete="email"
                            type="email"
                            maxLength={254}
                            value={customerEmail}
                            onChange={(event) => setCustomerEmail(event.target.value)}
                            placeholder="Optional"
                            className="sf-input"
                          />
                        </div>

                      </div>
                    </section>

                    <section className="sf-card p-5 sm:p-7">
                      <h2 className="text-lg font-semibold">
                        Delivery Method
                      </h2>

                      <div className="mt-5 grid gap-3 sm:grid-cols-2">

                        {settings?.delivery_enabled && (
                          <label className="sf-option">
                            <input
                              type="radio"
                              name="deliveryMethod"
                              value="delivery"
                              checked={deliveryMethod === "delivery"}
                              onChange={() => setDeliveryMethod("delivery")}
                              className="mr-2 accent-gold"
                            />

                            <span className="font-semibold text-sm">
                              Islandwide Delivery
                            </span>

                            <p className="mt-2 text-xs text-mist">
                              Delivery fee: {formatPrice(Number(settings.delivery_fee))}
                            </p>
                          </label>
                        )}

                        {settings?.pickup_enabled && (
                          <label className="sf-option">
                            <input
                              type="radio"
                              name="deliveryMethod"
                              value="pickup"
                              checked={deliveryMethod === "pickup"}
                              onChange={() => setDeliveryMethod("pickup")}
                              className="mr-2 accent-gold"
                            />

                            <span className="font-semibold text-sm">
                              Shop Pickup
                            </span>

                            <p className="mt-2 text-xs text-mist">
                              Collect from our Ratnapura shop.
                            </p>
                          </label>
                        )}

                      </div>

                      {deliveryMethod === "delivery" && (
                        <div className="mt-5 grid gap-4">

                          <div>
                            <label htmlFor="address" className="mb-2 block text-sm font-medium">
                              Street Address *
                            </label>

                            <textarea
                              id="address"
                              autoComplete="street-address"
                              required
                              maxLength={300}
                              rows={3}
                              value={address}
                              onChange={(event) => setAddress(event.target.value)}
                              placeholder="House number, street and address"
                              className="sf-input"
                            />
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label htmlFor="city" className="mb-2 block text-sm font-medium">
                                City / Town *
                              </label>

                              <input
                                id="city"
                                autoComplete="address-level2"
                                required
                                maxLength={100}
                                value={city}
                                onChange={(event) => setCity(event.target.value)}
                                placeholder="Your city or town"
                                className="sf-input"
                              />
                            </div>

                            <div>
                              <label htmlFor="postalCode" className="mb-2 block text-sm font-medium">
                                Postal Code
                              </label>

                              <input
                                id="postalCode"
                                autoComplete="postal-code"
                                maxLength={20}
                                value={postalCode}
                                onChange={(event) => setPostalCode(event.target.value)}
                                placeholder="Optional"
                                className="sf-input"
                              />
                            </div>
                          </div>

                        </div>
                      )}

                      {deliveryMethod === "pickup" && (
                        <div className="mt-5 bg-deep p-4">
                          <p className="text-sm font-semibold">
                            Shop Collection
                          </p>

                          <p className="mt-2 text-sm leading-6 text-mist">
                            Pradeep Radio Electronics & Sasandi Enterprises
                            <br />
                            209, Goodshed Road,
                            <br />
                            Ratnapura, Sri Lanka.
                          </p>
                        </div>
                      )}

                    </section>

                    <section className="sf-card p-5 sm:p-7">
                      <h2 className="text-lg font-semibold">
                        Payment Method
                      </h2>

                      <div className="mt-5 space-y-3">

                        {settings?.bank_transfer_enabled && (
                          <label className="sf-option flex items-start gap-3">
                            <input
                              type="radio"
                              name="paymentMethod"
                              checked={paymentMethod === "bank_transfer"}
                              onChange={() => setPaymentMethod("bank_transfer")}
                              className="mt-1 accent-gold"
                            />

                            <div>
                              <p className="text-sm font-semibold">
                                Bank Transfer
                              </p>

                              <p className="mt-1 text-xs leading-5 text-mist">
                                Order confirmation and bank payment instructions
                                will be provided by our shop.
                              </p>
                            </div>
                          </label>
                        )}

                        {settings?.cod_enabled && (
                          <label className="sf-option flex items-start gap-3">
                            <input
                              type="radio"
                              name="paymentMethod"
                              checked={paymentMethod === "cod"}
                              onChange={() => setPaymentMethod("cod")}
                              className="mt-1 accent-gold"
                            />

                            <div>
                              <p className="text-sm font-semibold">
                                Cash on Delivery
                              </p>

                              <p className="mt-1 text-xs text-mist">
                                Pay when your order is delivered.
                              </p>
                            </div>
                          </label>
                        )}

                        {hasPaymentMethod && (
                          <p className="text-xs leading-5 text-dim">
                            Card payment is not available for online orders.
                          </p>
                        )}

                        {!hasPaymentMethod && (
                          <p className="sf-notice p-4 text-sm text-warn">
                            Online checkout is temporarily unavailable.
                            Please contact our shop.
                          </p>
                        )}

                      </div>
                    </section>

                    <section className="sf-card p-5 sm:p-7">
                      <label htmlFor="customerNote" className="mb-2 block text-sm font-semibold">
                        Order Note (Optional)
                      </label>

                      <textarea
                        id="customerNote"
                        rows={3}
                        maxLength={500}
                        value={customerNote}
                        onChange={(event) => setCustomerNote(event.target.value)}
                        placeholder="Additional delivery or order instructions..."
                        className="sf-input"
                      />
                    </section>

                  </div>

                  {/* Order Summary */}
                  <aside className="sf-card p-5 sm:p-7 lg:sticky lg:top-22">

                    <h2 className="text-lg font-semibold">
                      Order Summary
                    </h2>

                    <div className="mt-5 space-y-4">
                      {items.map((item) => (
                        <div
                          key={item.productId}
                          className="flex items-start gap-3"
                        >
                          <StoreImage
                            src={item.imageUrl}
                            alt=""
                            className="h-14 w-14 shrink-0"
                            imageClassName="p-1"
                          />

                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-sm font-medium">
                              {item.name}
                            </p>

                            <p className="mt-1 text-xs text-mist">
                              Quantity: {item.quantity}
                            </p>
                          </div>

                          <p className="shrink-0 text-sm font-semibold">
                            {formatPrice(item.unitPrice * item.quantity)}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6 space-y-3 border-t border-line pt-5 text-sm">

                      <div className="flex justify-between gap-4 text-mist">
                        <span>Subtotal</span>
                        <span>{formatPrice(subtotal)}</span>
                      </div>

                      <div className="flex justify-between gap-4 text-mist">
                        <span>Delivery</span>
                        <span>{formatPrice(deliveryFee)}</span>
                      </div>

                      <div className="flex justify-between gap-4 border-t border-line pt-4 font-bold">
                        <span>Total</span>
                        <span className="text-xl text-snow">
                          {formatPrice(estimatedTotal)}
                        </span>
                      </div>

                    </div>

                    <p className="mt-5 text-xs leading-5 text-mist">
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
                      className="sf-btn sf-btn-gold mt-6 w-full"
                    >
                      {submitting ? "Placing Your Order..." : "Place Order"}
                    </button>

                    <p className="mt-3 text-center text-xs text-dim">
                      Your order will remain pending until confirmed by our shop.
                    </p>

                  </aside>

                </div>
              </form>
            )}
          </>
        )}

      </div>
    </StoreShell>
  );
}