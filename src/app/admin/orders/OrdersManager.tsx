"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import ReceiptDocument, { type ReceiptData } from "@/components/ReceiptDocument";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  price: number | string | null;
  pricing_mode: "fixed" | "inquiry";
  is_active: boolean;
};

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string;
  order_source: "website" | "whatsapp" | "admin";
  order_status: string;
  delivery_method: "delivery" | "pickup";
  delivery_address: Record<string, unknown>;
  customer_note: string | null;
  subtotal: number | string;
  delivery_fee: number | string;
  total_amount: number | string;
  payment_method: string | null;
  payment_status: string;
  stock_reserved: boolean;
  created_at: string;
};

type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_sku: string | null;
  quantity: number;
  unit_price: number | string;
  line_total: number | string;
};

type StoreSettings = {
  bank_transfer_enabled: boolean;
  card_payment_enabled: boolean;
  cod_enabled: boolean;
  delivery_enabled: boolean;
  pickup_enabled: boolean;
};

type NewOrderItem = {
  productId: string;
  quantity: string;
};

type OrderSource = "whatsapp" | "admin";
type DeliveryMethod = "delivery" | "pickup";
type PaymentMethod = "" | "bank_transfer" | "card" | "cod";

const initialItems: NewOrderItem[] = [
  { productId: "", quantity: "1" },
];

function money(value: number | string) {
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
  }).format(new Date(value));
}

function statusStyle(status: string) {
  switch (status) {
    case "pending":
      return "bg-amber-500/10 text-amber-300";
    case "confirmed":
    case "processing":
      return "bg-blue-500/10 text-blue-300";
    case "ready_for_pickup":
      return "bg-purple-500/10 text-purple-300";
    case "shipped":
      return "bg-indigo-500/10 text-indigo-300";
    case "delivered":
      return "bg-green-500/10 text-green-300";
    case "cancelled":
      return "bg-red-500/10 text-red-300";
    default:
      return "bg-gray-500/10 text-gray-300";
  }
}

function readableStatus(status: string) {
  return status.replaceAll("_", " ").toUpperCase();
}

function getPaymentMethodLabel(method?: string | null) {
  if (method === "cod") return "Cash on Delivery";
  if (method === "card") return "Online Card";
  if (method === "bank_transfer") return "Bank Transfer";
  return "Not selected";
}

function formatDeliveryAddress(
  method: "delivery" | "pickup",
  rawAddress: Record<string, unknown> | null | undefined
) {
  if (method !== "delivery" || !rawAddress) return null;
  const parts = [
    rawAddress.address,
    rawAddress.city,
    rawAddress.postal_code,
  ]
    .map((v) => String(v ?? "").trim())
    .filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

function normalizeWhatsAppPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits || digits === "0000000000") return "";
  if (digits.startsWith("94")) return digits;
  if (digits.startsWith("0")) return `94${digits.slice(1)}`;
  return `94${digits}`;
}

export default function OrdersManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [orderSource, setOrderSource] = useState<OrderSource>("whatsapp");
  const [deliveryMethod, setDeliveryMethod] =
    useState<DeliveryMethod>("delivery");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("");
  const [customerNote, setCustomerNote] = useState("");
  const [newItems, setNewItems] = useState<NewOrderItem[]>(initialItems);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workingOrderId, setWorkingOrderId] = useState<string | null>(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Invoice Preview / PDF / WhatsApp state
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState<Order | null>(
    null
  );
  const [invoicePaperWidth, setInvoicePaperWidth] = useState<"80mm" | "A4">(
    "A4"
  );
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const [
        orderResult,
        itemResult,
        productResult,
        settingsResult,
      ] = await Promise.all([
        supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("order_items")
          .select("*"),

        supabase
          .from("products")
          .select("id, name, sku, price, pricing_mode, is_active")
          .order("name", { ascending: true }),

        supabase
          .from("store_settings")
          .select("*")
          .eq("id", true)
          .maybeSingle(),
      ]);

      if (orderResult.error) throw orderResult.error;
      if (itemResult.error) throw itemResult.error;
      if (productResult.error) throw productResult.error;
      if (settingsResult.error) throw settingsResult.error;

      setOrders((orderResult.data ?? []) as Order[]);
      setOrderItems((itemResult.data ?? []) as OrderItem[]);
      setProducts((productResult.data ?? []) as Product[]);

      setSettings(settingsResult.data as StoreSettings | null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load orders."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const availableProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.is_active &&
          product.pricing_mode === "fixed" &&
          product.price !== null
      ),
    [products]
  );

  const orderItemsByOrder = useMemo(() => {
    const result: Record<string, OrderItem[]> = {};

    for (const item of orderItems) {
      if (!result[item.order_id]) {
        result[item.order_id] = [];
      }

      result[item.order_id].push(item);
    }

    return result;
  }, [orderItems]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch = [
        order.order_number,
        order.customer_name,
        order.customer_phone,
        order.customer_email ?? "",
      ].some((value) => value.toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "all" || order.order_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const pendingCount = orders.filter(
    (order) => order.order_status === "pending"
  ).length;

  const activeCount = orders.filter(
    (order) =>
      ["confirmed", "processing", "ready_for_pickup", "shipped"].includes(
        order.order_status
      )
  ).length;

  const deliveredCount = orders.filter(
    (order) => order.order_status === "delivered"
  ).length;

  const selectedItemsTotal = useMemo(() => {
    return newItems.reduce((total, item) => {
      const product = availableProducts.find(
        (entry) => entry.id === item.productId
      );

      const quantity = Number(item.quantity);

      if (
        !product ||
        !Number.isInteger(quantity) ||
        quantity <= 0 ||
        product.price === null
      ) {
        return total;
      }

      return total + Number(product.price) * quantity;
    }, 0);
  }, [newItems, availableProducts]);

  function resetForm() {
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setOrderSource("whatsapp");
    setDeliveryMethod("delivery");
    setDeliveryAddress("");
    setDeliveryFee("0");
    setPaymentMethod("");
    setCustomerNote("");
    setNewItems([{ productId: "", quantity: "1" }]);
  }

  function updateItem(
    index: number,
    field: keyof NewOrderItem,
    value: string
  ) {
    setNewItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      )
    );
  }

  function addItemRow() {
    setNewItems((current) => [
      ...current,
      { productId: "", quantity: "1" },
    ]);
  }

  function removeItemRow(index: number) {
    setNewItems((current) =>
      current.length === 1
        ? current
        : current.filter((_, itemIndex) => itemIndex !== index)
    );
  }

  async function handleCreateOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      if (!settings) {
        throw new Error("Store settings could not be loaded.");
      }

      if (!customerName.trim() || !customerPhone.trim()) {
        throw new Error("Customer name and phone number are required.");
      }

      if (deliveryMethod === "delivery" && !deliveryAddress.trim()) {
        throw new Error("Enter the delivery address.");
      }

      const fee = Number(deliveryFee);

      if (!Number.isFinite(fee) || fee < 0) {
        throw new Error("Enter a valid delivery fee.");
      }

      if (!newItems.length) {
        throw new Error("Add at least one product.");
      }

      const items = newItems.map((item) => {
        const quantity = Number(item.quantity);

        if (!item.productId) {
          throw new Error("Select a product for every order item.");
        }

        if (!Number.isInteger(quantity) || quantity <= 0) {
          throw new Error("Product quantities must be positive whole numbers.");
        }

        return {
          product_id: item.productId,
          quantity,
        };
      });

      const uniqueProductIds = new Set(items.map((item) => item.product_id));

      if (uniqueProductIds.size !== items.length) {
        throw new Error("Select each product only once. Change its quantity instead.");
      }

      if (paymentMethod === "bank_transfer" && !settings.bank_transfer_enabled) {
        throw new Error("Bank transfer is currently disabled.");
      }

      if (paymentMethod === "card" && !settings.card_payment_enabled) {
        throw new Error("Card payment is currently disabled.");
      }

      if (paymentMethod === "cod" && !settings.cod_enabled) {
        throw new Error("Cash on delivery is currently disabled.");
      }

      const supabase = createClient();

      const { error } = await supabase.rpc("create_admin_order", {
        p_customer_name: customerName.trim(),
        p_customer_phone: customerPhone.trim(),
        p_customer_email: customerEmail.trim() || null,
        p_order_source: orderSource,
        p_delivery_method: deliveryMethod,
        p_delivery_address:
          deliveryMethod === "delivery"
            ? { address: deliveryAddress.trim() }
            : {},
        p_customer_note: customerNote.trim() || null,
        p_delivery_fee: fee,
        p_payment_method: paymentMethod || null,
        p_items: items,
      });

      if (error) throw error;

      resetForm();
      setSuccessMessage(
        "Order created successfully. It is pending and stock has not been deducted."
      );

      await loadData();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not create order."
      );
    } finally {
      setSaving(false);
    }
  }

  async function performOrderAction(
    order: Order,
    action: "confirm" | "cancel" | "next"
  ) {
    const descriptions = {
      confirm: `Confirm ${order.order_number} and reserve its stock?`,
      cancel: `Cancel ${order.order_number}? Reserved stock, if any, will be released.`,
      next: `Move ${order.order_number} to the next stage?`,
    };

    if (!window.confirm(descriptions[action])) return;

    setWorkingOrderId(order.id);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const supabase = createClient();
      let error: { message: string } | null = null;

      if (action === "confirm") {
        const result = await supabase.rpc(
          "confirm_order_and_reserve_stock",
          { p_order_id: order.id }
        );
        error = result.error;
      } else if (action === "cancel") {
        const result = await supabase.rpc(
          "cancel_order_and_release_stock",
          { p_order_id: order.id }
        );
        error = result.error;
      } else {
        let nextStatus = "";

        if (order.order_status === "confirmed") {
          nextStatus = "processing";
        } else if (order.order_status === "processing") {
          nextStatus =
            order.delivery_method === "pickup"
              ? "ready_for_pickup"
              : "shipped";
        } else if (
          order.order_status === "ready_for_pickup" ||
          order.order_status === "shipped"
        ) {
          nextStatus = "delivered";
        }

        if (!nextStatus) {
          throw new Error("There is no next status for this order.");
        }

        const result = await supabase.rpc("update_order_status", {
          p_order_id: order.id,
          p_new_status: nextStatus,
        });

        error = result.error;
      }

      if (error) throw new Error(error.message);

      const messages = {
        confirm: "Order confirmed and stock reserved.",
        cancel: "Order cancelled and reserved stock released if applicable.",
        next: "Order status updated successfully.",
      };

      setSuccessMessage(messages[action]);
      await loadData();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not update order."
      );
    } finally {
      setWorkingOrderId(null);
    }
  }

  function getNextActionLabel(order: Order) {
    if (order.order_status === "confirmed") return "Start Processing";

    if (order.order_status === "processing") {
      return order.delivery_method === "pickup"
        ? "Ready for Pickup"
        : "Mark as Shipped";
    }

    if (
      order.order_status === "ready_for_pickup" ||
      order.order_status === "shipped"
    ) {
      return "Mark as Delivered";
    }

    return null;
  }

  function sourceLabel(source: string) {
    if (source === "whatsapp") return "WhatsApp";
    if (source === "admin") return "Shop / Admin";
    return "Website";
  }

  function buildReceiptForOrder(order: Order): ReceiptData {
    const items = orderItemsByOrder[order.id] ?? [];
    const addressText = formatDeliveryAddress(
      order.delivery_method,
      order.delivery_address
    );

    return {
      mode: "online_bank_transfer",
      orderNumber: order.order_number,
      date: order.created_at,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      deliveryMethod: order.delivery_method,
      deliveryAddress: addressText,
      items: items.map((item) => ({
        name: item.product_name,
        sku: item.product_sku,
        quantity: item.quantity,
        unitPrice: Number(item.unit_price),
        lineTotal: Number(item.line_total),
      })),
      subtotal: Number(order.subtotal),
      deliveryFee: Number(order.delivery_fee),
      totalAmount: Number(order.total_amount),
      paymentMethodLabel: getPaymentMethodLabel(order.payment_method),
      paymentStatus: order.payment_status,
    };
  }

  function openInvoicePreview(order: Order) {
    setActiveInvoiceOrder(order);
  }

  function handlePrintInvoice() {
    window.print();
  }

  async function handleDownloadInvoicePdf(order: Order) {
    setActiveInvoiceOrder(order);
    setDownloadingPdf(true);
    setErrorMessage("");

    try {
      await new Promise((resolve) => setTimeout(resolve, 120));

      const element = document.getElementById("orders-invoice-preview");
      if (!element) throw new Error("Invoice preview not found.");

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
        invoicePaperWidth === "80mm"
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
      pdf.save(`${order.order_number}-invoice.pdf`);
    } catch {
      window.print();
    } finally {
      setDownloadingPdf(false);
    }
  }

  function handleSendWhatsAppInvoice(order: Order) {
    const phone = normalizeWhatsAppPhone(order.customer_phone);
    const items = orderItemsByOrder[order.id] ?? [];
    const paymentLabel = getPaymentMethodLabel(order.payment_method);
    const isPaid = order.payment_status === "paid";
    const addressText = formatDeliveryAddress(
      order.delivery_method,
      order.delivery_address
    );

    const itemLines = items
      .map(
        (item) =>
          `• ${item.product_name} x${item.quantity} — ${money(item.line_total)}`
      )
      .join("\n");

    const message = [
      `Hello ${order.customer_name},`,
      isPaid
        ? `Thank you for your payment with *Pradeep Radio Electronics & Sasandi Enterprises*.`
        : `Here is your invoice from *Pradeep Radio Electronics & Sasandi Enterprises*.`,
      ``,
      `*Invoice / Order:* ${order.order_number}`,
      `*Payment:* ${paymentLabel} (${order.payment_status.replaceAll("_", " ")})`,
      addressText ? `*Delivery Address:* ${addressText}` : "",
      itemLines ? `*Items:*\n${itemLines}` : "",
      `*Total:* ${money(order.total_amount)}`,
      ``,
      `Please find your invoice PDF attached (downloaded from admin panel).`,
    ]
      .filter((line) => line !== "")
      .join("\n");

    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  }

  const activeReceipt = activeInvoiceOrder
    ? buildReceiptForOrder(activeInvoiceOrder)
    : null;

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-8 text-white sm:px-6 lg:px-8">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #orders-print-portal,
          #orders-print-portal * {
            visibility: visible !important;
          }
          #orders-print-portal {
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

        <div className="mb-8">
          <a href="/admin" className="text-sm text-[#D5A84B] hover:underline">
            ← Back to Dashboard
          </a>

          <h1 className="mt-3 text-3xl font-bold">Orders Management</h1>

          <p className="mt-2 text-sm text-gray-400">
            Manage website, WhatsApp and shop orders.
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
            <p className="text-sm text-gray-400">Total Orders</p>
            <p className="mt-2 text-3xl font-bold text-[#D5A84B]">
              {orders.length}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Pending Orders</p>
            <p className="mt-2 text-3xl font-bold text-amber-300">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Active Orders</p>
            <p className="mt-2 text-3xl font-bold text-blue-300">
              {activeCount}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Delivered Orders</p>
            <p className="mt-2 text-3xl font-bold text-green-300">
              {deliveredCount}
            </p>
          </div>
        </section>

        <section className="mb-9 rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">
          <h2 className="mb-2 text-xl font-semibold">Create Manual Order</h2>

          <p className="mb-6 text-xs text-gray-400">
            Add an order received through WhatsApp or directly at the shop.
            Stock will not be deducted until you confirm the order.
          </p>

          <form onSubmit={handleCreateOrder} className="space-y-6">

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Customer Name *
                </label>
                <input
                  required
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Customer full name"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Phone Number *
                </label>
                <input
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(event) => setCustomerPhone(event.target.value)}
                  placeholder="07XXXXXXXX"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Email Address
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(event) => setCustomerEmail(event.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Order Source *
                </label>
                <select
                  value={orderSource}
                  onChange={(event) =>
                    setOrderSource(event.target.value as OrderSource)
                  }
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                >
                  <option value="whatsapp">WhatsApp</option>
                  <option value="admin">Shop / Direct Customer</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Delivery Method *
                </label>
                <select
                  value={deliveryMethod}
                  onChange={(event) => {
                    const value = event.target.value as DeliveryMethod;
                    setDeliveryMethod(value);
                    setDeliveryFee("0");
                  }}
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                >
                  <option value="delivery" disabled={settings?.delivery_enabled === false}>
                    Islandwide Delivery
                  </option>
                  <option value="pickup" disabled={settings?.pickup_enabled === false}>
                    Shop Pickup
                  </option>
                </select>
              </div>

              {deliveryMethod === "delivery" && (
                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Delivery Fee (LKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={deliveryFee}
                    onChange={(event) => setDeliveryFee(event.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                  />
                </div>
              )}

              {deliveryMethod === "delivery" && (
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm text-gray-300">
                    Delivery Address *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={deliveryAddress}
                    onChange={(event) => setDeliveryAddress(event.target.value)}
                    placeholder="House number, street, city and postal code"
                    className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                  />
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(event) =>
                    setPaymentMethod(event.target.value as PaymentMethod)
                  }
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                >
                  <option value="">Not selected yet</option>
                  <option
                    value="bank_transfer"
                    disabled={settings?.bank_transfer_enabled === false}
                  >
                    Bank Transfer
                  </option>
                  <option
                    value="card"
                    disabled={settings?.card_payment_enabled === false}
                  >
                    Online Card Payment
                  </option>
                  <option
                    value="cod"
                    disabled={!settings?.cod_enabled}
                  >
                    Cash on Delivery
                  </option>
                </select>
                <p className="mt-2 text-xs text-gray-500">
                  Payment processing and verification will be connected separately.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Customer Note
                </label>
                <input
                  value={customerNote}
                  onChange={(event) => setCustomerNote(event.target.value)}
                  placeholder="Optional order note"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>
            </div>

            <div className="border-t border-white/10 pt-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">Order Items</h3>

                <button
                  type="button"
                  onClick={addItemRow}
                  className="rounded-lg border border-[#D5A84B]/40 px-4 py-2 text-sm text-[#D5A84B] hover:bg-[#D5A84B]/10"
                >
                  + Add Another Product
                </button>
              </div>

              <div className="space-y-3">
                {newItems.map((item, index) => {
                  const selectedProduct = availableProducts.find(
                    (product) => product.id === item.productId
                  );

                  return (
                    <div
                      key={index}
                      className="grid gap-3 rounded-lg border border-white/10 bg-[#071426] p-4 md:grid-cols-[1fr_120px_auto]"
                    >
                      <div>
                        <label className="mb-2 block text-xs text-gray-400">
                          Product
                        </label>

                        <select
                          required
                          value={item.productId}
                          onChange={(event) =>
                            updateItem(index, "productId", event.target.value)
                          }
                          className="w-full rounded-lg border border-white/10 bg-[#10233B] px-3 py-3 text-sm outline-none focus:border-[#D5A84B]"
                        >
                          <option value="">Select product</option>

                          {availableProducts.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name} — {money(product.price!)}
                            </option>
                          ))}
                        </select>

                        {selectedProduct?.sku && (
                          <p className="mt-2 text-xs text-gray-500">
                            SKU: {selectedProduct.sku}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="mb-2 block text-xs text-gray-400">
                          Quantity
                        </label>
                        <input
                          required
                          type="number"
                          min="1"
                          step="1"
                          value={item.quantity}
                          onChange={(event) =>
                            updateItem(index, "quantity", event.target.value)
                          }
                          className="w-full rounded-lg border border-white/10 bg-[#10233B] px-3 py-3 text-sm outline-none focus:border-[#D5A84B]"
                        />
                      </div>

                      <div className="flex items-end">
                        <button
                          type="button"
                          onClick={() => removeItemRow(index)}
                          disabled={newItems.length === 1}
                          className="w-full rounded-lg border border-white/10 px-4 py-3 text-xs text-gray-300 hover:border-red-400 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-30 md:w-auto"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {availableProducts.length === 0 && (
                <p className="mt-3 text-sm text-amber-300">
                  No active fixed-price products are available. Add a fixed-price
                  product before creating an order.
                </p>
              )}

              <div className="mt-5 rounded-xl border border-white/10 bg-[#071426] p-5">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm text-gray-400">Products Subtotal</span>
                  <span className="font-semibold">{money(selectedItemsTotal)}</span>
                </div>

                <div className="mt-2 flex items-center justify-between gap-4">
                  <span className="text-sm text-gray-400">Delivery Fee</span>
                  <span className="font-semibold">
                    {money(
                      deliveryMethod === "delivery" && Number(deliveryFee) >= 0
                        ? Number(deliveryFee) || 0
                        : 0
                    )}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                  <span className="font-semibold">Estimated Total</span>
                  <span className="text-xl font-bold text-[#D5A84B]">
                    {money(
                      selectedItemsTotal +
                        (deliveryMethod === "delivery" && Number(deliveryFee) >= 0
                          ? Number(deliveryFee) || 0
                          : 0)
                    )}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || loading || availableProducts.length === 0}
              className="rounded-lg bg-[#D5A84B] px-7 py-3 font-semibold text-[#071426] hover:bg-[#E6BD68] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Creating Order..." : "Create Pending Order"}
            </button>

          </form>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">

          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold">All Orders</h2>
              <p className="mt-1 text-xs text-gray-400">
                Review orders and manage their progress.
              </p>
            </div>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order, customer or phone..."
              className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-sm outline-none focus:border-[#D5A84B] lg:max-w-sm"
            />
          </div>

          <div className="mb-6 flex flex-wrap gap-2">
            {[
              ["all", "All"],
              ["pending", "Pending"],
              ["confirmed", "Confirmed"],
              ["processing", "Processing"],
              ["shipped", "Shipped"],
              ["ready_for_pickup", "Ready for Pickup"],
              ["delivered", "Delivered"],
              ["cancelled", "Cancelled"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatusFilter(value)}
                className={`rounded-lg px-3 py-2 text-xs font-medium ${
                  statusFilter === value
                    ? "bg-[#D5A84B] text-[#071426]"
                    : "border border-white/10 text-gray-300 hover:border-[#D5A84B]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="py-12 text-center text-gray-400">Loading orders...</p>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 py-12 text-center">
              <p className="font-medium">No orders found</p>
              <p className="mt-2 text-sm text-gray-400">
                Create a manual order above or change your search.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const items = orderItemsByOrder[order.id] ?? [];
                const isExpanded = expandedOrderId === order.id;
                const nextAction = getNextActionLabel(order);
                const isWorking = workingOrderId === order.id;
                const formattedAddress = formatDeliveryAddress(
                  order.delivery_method,
                  order.delivery_address
                );

                return (
                  <article
                    key={order.id}
                    className="rounded-xl border border-white/10 bg-[#071426] p-4 sm:p-5"
                  >
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-[#D5A84B]">
                            {order.order_number}
                          </h3>

                          <span
                            className={`rounded-full px-3 py-1 text-[10px] font-semibold ${statusStyle(order.order_status)}`}
                          >
                            {readableStatus(order.order_status)}
                          </span>
                        </div>

                        <p className="mt-3 font-medium">{order.customer_name}</p>

                        <p className="mt-1 text-xs text-gray-400">
                          {order.customer_phone}
                          {order.customer_email ? ` • ${order.customer_email}` : ""}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-400">
                          <span>{sourceLabel(order.order_source)}</span>
                          <span>•</span>
                          <span>
                            {order.delivery_method === "pickup"
                              ? "Shop Pickup"
                              : "Delivery"}
                          </span>
                          <span>•</span>
                          <span>{formatDate(order.created_at)}</span>
                        </div>

                        <p className="mt-3 text-sm text-gray-400">
                          Payment:{" "}
                          <span className="text-gray-200">
                            {getPaymentMethodLabel(order.payment_method)}
                          </span>
                          {" · "}
                          <span className="text-gray-200">
                            {order.payment_status.replaceAll("_", " ")}
                          </span>
                        </p>

                        <p className="mt-2 text-sm text-gray-400">
                          Stock:{" "}
                          <span className={order.stock_reserved ? "text-green-300" : "text-amber-300"}>
                            {order.stock_reserved ? "Reserved" : "Not reserved"}
                          </span>
                        </p>
                      </div>

                      <div className="xl:text-right">
                        <p className="text-xs text-gray-400">Order Total</p>
                        <p className="mt-1 text-xl font-bold text-white">
                          {money(order.total_amount)}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedOrderId(isExpanded ? null : order.id)
                          }
                          className="mt-3 text-xs text-[#D5A84B] hover:underline"
                        >
                          {isExpanded ? "Hide Details" : "View Order Details"}
                        </button>
                      </div>

                    </div>

                    {isExpanded && (
                      <div className="mt-5 border-t border-white/10 pt-5">

                        <h4 className="mb-3 text-sm font-semibold">
                          Order Items
                        </h4>

                        {items.length === 0 ? (
                          <p className="text-sm text-gray-400">
                            No order items found.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {items.map((item) => (
                              <div
                                key={item.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#10233B] p-3"
                              >
                                <div>
                                  <p className="text-sm font-medium">
                                    {item.product_name}
                                  </p>
                                  <p className="mt-1 text-xs text-gray-400">
                                    {item.product_sku || "No SKU"} · Qty: {item.quantity}
                                  </p>
                                </div>

                                <p className="text-sm font-semibold">
                                  {money(item.line_total)}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="mt-4 space-y-2 text-sm">
                          <div className="flex justify-between gap-3 text-gray-400">
                            <span>Subtotal</span>
                            <span>{money(order.subtotal)}</span>
                          </div>
                          <div className="flex justify-between gap-3 text-gray-400">
                            <span>Delivery Fee</span>
                            <span>{money(order.delivery_fee)}</span>
                          </div>
                          <div className="flex justify-between gap-3 border-t border-white/10 pt-3 font-semibold">
                            <span>Total</span>
                            <span className="text-[#D5A84B]">
                              {money(order.total_amount)}
                            </span>
                          </div>
                        </div>

                        {order.delivery_method === "delivery" && (
                          <div className="mt-4 rounded-lg bg-[#10233B] p-3">
                            <p className="text-xs text-gray-400">Delivery Address</p>
                            <p className="mt-1 text-sm">
                              {formattedAddress ?? "Not provided"}
                            </p>
                          </div>
                        )}

                        {order.customer_note && (
                          <div className="mt-3 rounded-lg bg-[#10233B] p-3">
                            <p className="text-xs text-gray-400">Customer Note</p>
                            <p className="mt-1 text-sm">{order.customer_note}</p>
                          </div>
                        )}

                      </div>
                    )}

                    <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">

                      {order.order_status === "pending" && (
                        <button
                          type="button"
                          disabled={isWorking}
                          onClick={() => performOrderAction(order, "confirm")}
                          className="rounded-lg bg-[#D5A84B] px-4 py-2 text-xs font-semibold text-[#071426] hover:bg-[#E6BD68] disabled:opacity-50"
                        >
                          {isWorking ? "Please wait..." : "Confirm & Reserve Stock"}
                        </button>
                      )}

                      {nextAction && (
                        <button
                          type="button"
                          disabled={isWorking}
                          onClick={() => performOrderAction(order, "next")}
                          className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium hover:border-[#D5A84B] hover:text-[#D5A84B] disabled:opacity-50"
                        >
                          {nextAction}
                        </button>
                      )}

                      {["pending", "confirmed"].includes(order.order_status) && (
                        <button
                          type="button"
                          disabled={isWorking}
                          onClick={() => performOrderAction(order, "cancel")}
                          className="rounded-lg border border-red-500/30 px-4 py-2 text-xs font-medium text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                        >
                          Cancel Order
                        </button>
                      )}

                      {/* Invoice Preview / PDF / WhatsApp */}
                      <button
                        type="button"
                        onClick={() => openInvoicePreview(order)}
                        className="rounded-lg border border-[#D5A84B]/50 px-4 py-2 text-xs font-semibold text-[#D5A84B] hover:bg-[#D5A84B]/10"
                      >
                        Preview Invoice
                      </button>

                      <button
                        type="button"
                        disabled={downloadingPdf}
                        onClick={() => void handleDownloadInvoicePdf(order)}
                        className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-gray-200 hover:border-[#D5A84B] hover:text-[#D5A84B] disabled:opacity-40"
                      >
                        {downloadingPdf ? "PDF..." : "Download PDF"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSendWhatsAppInvoice(order)}
                        className="rounded-lg bg-emerald-600/20 px-4 py-2 text-xs font-semibold text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30"
                      >
                        WhatsApp Invoice
                      </button>

                    </div>

                  </article>
                );
              })}
            </div>
          )}

        </section>

        <p className="mt-7 text-center text-xs text-gray-500">
          Pradeep Radio Electronics &amp; Sasandi Enterprises
        </p>

      </div>

      {/* Invoice Modal + Print Portal */}
      {activeInvoiceOrder && activeReceipt && (
        <div
          id="orders-print-portal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-[#10233B] p-5 text-white shadow-2xl print:max-h-none print:w-auto print:overflow-visible print:border-0 print:bg-transparent print:p-0 print:shadow-none">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
              <div>
                <h3 className="text-base font-bold">
                  Invoice — {activeInvoiceOrder.order_number}
                </h3>
                <p className="text-xs text-gray-400">
                  {getPaymentMethodLabel(activeInvoiceOrder.payment_method)} ·{" "}
                  {readableStatus(activeInvoiceOrder.payment_status)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={invoicePaperWidth}
                  onChange={(e) =>
                    setInvoicePaperWidth(e.target.value as "80mm" | "A4")
                  }
                  className="rounded-lg border border-white/15 bg-[#071426] px-3 py-2 text-xs text-white outline-none focus:border-[#D5A84B]"
                >
                  <option value="A4">A4 Sheet</option>
                  <option value="80mm">80mm Thermal</option>
                </select>

                <button
                  type="button"
                  onClick={handlePrintInvoice}
                  className="rounded-lg bg-[#D5A84B] px-3.5 py-2 text-xs font-bold text-[#071426] hover:bg-[#E6BD68]"
                >
                  Print
                </button>

                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() => void handleDownloadInvoicePdf(activeInvoiceOrder)}
                  className="rounded-lg border border-[#D5A84B] px-3.5 py-2 text-xs font-semibold text-[#D5A84B] hover:bg-[#D5A84B]/10 disabled:opacity-40"
                >
                  {downloadingPdf ? "Generating..." : "Download PDF"}
                </button>

                <button
                  type="button"
                  onClick={() => handleSendWhatsAppInvoice(activeInvoiceOrder)}
                  className="rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30"
                >
                  WhatsApp
                </button>

                <button
                  type="button"
                  onClick={() => setActiveInvoiceOrder(null)}
                  className="rounded-lg border border-white/20 px-3 py-2 text-xs text-gray-200 hover:bg-white/10"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-gray-100 p-4 print:bg-transparent print:p-0">
              <ReceiptDocument
                id="orders-invoice-preview"
                receipt={activeReceipt}
                paperWidth={invoicePaperWidth}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}