
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Order = {
  id: string;
  order_number: string;
  customer_id: string | null;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string;
  order_status: string;
  payment_status: string;
  order_source: string;
  total_amount: number | string;
  created_at: string;
};

type Customer = {
  key: string;
  name: string;
  phone: string;
  email: string;
  orders: Order[];
  totalPaid: number;
  lastOrderDate: string;
};

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");

  if (digits.startsWith("0")) {
    return `94${digits.slice(1)}`;
  }

  return digits;
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function readableStatus(value: string) {
  return value.replaceAll("_", " ").toUpperCase();
}

export default function CustomersManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          order_number,
          customer_id,
          customer_name,
          customer_email,
          customer_phone,
          order_status,
          payment_status,
          order_source,
          total_amount,
          created_at
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setOrders((data ?? []) as Order[]);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load customers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const customers = useMemo(() => {
    const groups = new Map<string, Customer>();

    for (const order of orders) {
      const normalizedPhone = normalizePhone(order.customer_phone);
      const normalizedEmail = (order.customer_email ?? "").trim().toLowerCase();

      const key = normalizedPhone
        ? `phone:${normalizedPhone}`
        : normalizedEmail
          ? `email:${normalizedEmail}`
          : order.customer_id
            ? `user:${order.customer_id}`
            : `order:${order.id}`;

      const existing = groups.get(key);

      if (existing) {
        existing.orders.push(order);
        existing.totalPaid +=
          order.payment_status === "paid" ? Number(order.total_amount) : 0;

        if (!existing.email && order.customer_email) {
          existing.email = order.customer_email;
        }

        if (!existing.phone && order.customer_phone) {
          existing.phone = order.customer_phone;
        }
      } else {
        groups.set(key, {
          key,
          name: order.customer_name,
          phone: order.customer_phone,
          email: order.customer_email ?? "",
          orders: [order],
          totalPaid:
            order.payment_status === "paid" ? Number(order.total_amount) : 0,
          lastOrderDate: order.created_at,
        });
      }
    }

    return Array.from(groups.values()).sort(
      (a, b) =>
        new Date(b.lastOrderDate).getTime() -
        new Date(a.lastOrderDate).getTime()
    );
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return customers;

    return customers.filter((customer) =>
      [
        customer.name,
        customer.phone,
        customer.email,
        ...customer.orders.map((order) => order.order_number),
      ].some((value) => value.toLowerCase().includes(query))
    );
  }, [customers, search]);

  const returningCustomers = customers.filter(
    (customer) => customer.orders.length > 1
  ).length;

  const totalPaid = customers.reduce(
    (sum, customer) => sum + customer.totalPaid,
    0
  );

  function openWhatsApp(phone: string) {
    const number = normalizePhone(phone);

    if (number.length < 9) {
      window.alert("This customer does not have a valid phone number.");
      return;
    }

    window.open(
      `https://wa.me/${number}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8">
          <a href="/admin" className="text-sm text-[#D5A84B] hover:underline">
            ← Back to Dashboard
          </a>

          <h1 className="mt-3 text-3xl font-bold">
            Customers Management
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            View customer contact details and order history.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {errorMessage}
          </div>
        )}

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Total Customers</p>
            <p className="mt-2 text-3xl font-bold text-[#D5A84B]">
              {customers.length}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Returning Customers</p>
            <p className="mt-2 text-3xl font-bold text-blue-300">
              {returningCustomers}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Total Paid Orders Value</p>
            <p className="mt-2 text-2xl font-bold text-green-300">
              {formatMoney(totalPaid)}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">

          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Customer Directory</h2>
              <p className="mt-1 text-xs text-gray-400">
                Customers are grouped using their phone number where available.
              </p>
            </div>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, phone, email or order..."
              className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-sm outline-none focus:border-[#D5A84B] sm:max-w-sm"
            />
          </div>

          {loading ? (
            <p className="py-12 text-center text-gray-400">
              Loading customers...
            </p>
          ) : filteredCustomers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 py-12 text-center">
              <p className="font-medium">No customers found</p>
              <p className="mt-2 text-sm text-gray-400">
                Customers will appear here after orders are created.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCustomers.map((customer) => {
                const expanded = expandedKey === customer.key;

                return (
                  <article
                    key={customer.key}
                    className="rounded-xl border border-white/10 bg-[#071426] p-4 sm:p-5"
                  >

                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                      <div className="min-w-0">
                        <h3 className="break-words text-lg font-semibold">
                          {customer.name}
                        </h3>

                        <p className="mt-2 text-sm text-gray-300">
                          {customer.phone || "No phone number"}
                        </p>

                        <p className="mt-1 break-all text-xs text-gray-400">
                          {customer.email || "No email address"}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <span className="rounded-full bg-blue-500/10 px-3 py-1 text-[10px] font-semibold text-blue-300">
                            {customer.orders.length} ORDERS
                          </span>

                          {customer.orders.length > 1 && (
                            <span className="rounded-full bg-purple-500/10 px-3 py-1 text-[10px] font-semibold text-purple-300">
                              RETURNING CUSTOMER
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 lg:items-end">
                        <p className="text-xs text-gray-400">
                          Total Paid
                        </p>

                        <p className="text-xl font-bold text-green-300">
                          {formatMoney(customer.totalPaid)}
                        </p>

                        <p className="text-xs text-gray-500">
                          Last order: {formatDate(customer.lastOrderDate)}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => openWhatsApp(customer.phone)}
                            className="rounded-lg border border-green-500/30 px-4 py-2 text-xs font-medium text-green-300 hover:bg-green-500/10"
                          >
                            WhatsApp
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedKey(expanded ? null : customer.key)
                            }
                            className="rounded-lg border border-white/15 px-4 py-2 text-xs hover:border-[#D5A84B] hover:text-[#D5A84B]"
                          >
                            {expanded ? "Hide Orders" : "View Orders"}
                          </button>
                        </div>
                      </div>

                    </div>

                    {expanded && (
                      <div className="mt-5 space-y-3 border-t border-white/10 pt-5">
                        <h4 className="text-sm font-semibold">
                          Customer Order History
                        </h4>

                        {customer.orders.map((order) => (
                          <div
                            key={order.id}
                            className="flex flex-col gap-2 rounded-lg border border-white/10 bg-[#10233B] p-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <p className="font-medium text-[#D5A84B]">
                                {order.order_number}
                              </p>

                              <p className="mt-1 text-xs text-gray-400">
                                {formatDate(order.created_at)}
                              </p>

                              <p className="mt-1 text-xs text-gray-400">
                                {order.order_source.toUpperCase()} ·{" "}
                                {readableStatus(order.order_status)}
                              </p>
                            </div>

                            <div className="sm:text-right">
                              <p className="font-semibold">
                                {formatMoney(Number(order.total_amount))}
                              </p>

                              <p
                                className={`mt-1 text-xs ${
                                  order.payment_status === "paid"
                                    ? "text-green-300"
                                    : "text-amber-300"
                                }`}
                              >
                                Payment: {readableStatus(order.payment_status)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                  </article>
                );
              })}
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
