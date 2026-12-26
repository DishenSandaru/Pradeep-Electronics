
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AccountLogoutButton from "./AccountLogoutButton";

function formatMoney(value: number | string) {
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

function statusStyle(status: string) {
  switch (status) {
    case "pending":
      return "bg-amber-50 text-amber-700";
    case "confirmed":
    case "processing":
      return "bg-blue-50 text-blue-700";
    case "shipped":
    case "ready_for_pickup":
      return "bg-purple-50 text-purple-700";
    case "delivered":
      return "bg-green-50 text-green-700";
    case "cancelled":
      return "bg-red-50 text-red-700";
    default:
      return "bg-gray-100 text-gray-600";
  }
}

export default async function CustomerAccountPage() {
  const supabase = await createClient();

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (!userId) {
    redirect("/account/login");
  }

  const email =
    typeof claimsData.claims.email === "string"
      ? claimsData.claims.email
      : "";

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError || !profile) {
    redirect("/account/login");
  }

  // Admin and staff accounts should use the business dashboard.
  if (profile.role !== "customer") {
    redirect("/admin");
  }

  // RLS ensures customers can only read their own orders.
  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select(`
      id,
      order_number,
      order_status,
      delivery_method,
      payment_method,
      payment_status,
      total_amount,
      created_at
    `)
    .eq("customer_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (ordersError) {
    throw new Error("Could not load your order history.");
  }

  const customerOrders = orders ?? [];

  const pendingCount = customerOrders.filter(
    (order) => order.order_status === "pending"
  ).length;

  const paidTotal = customerOrders.reduce(
    (sum, order) =>
      sum + (order.payment_status === "paid" ? Number(order.total_amount) : 0),
    0
  );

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

          <div className="flex items-center gap-3">
            <Link
              href="/shop"
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium hover:border-[#D5A84B]"
            >
              Shop
            </Link>

            <AccountLogoutButton />
          </div>

        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10 sm:py-14">

        <section className="rounded-2xl bg-[#10233B] p-7 text-white sm:p-9">
          <p className="text-sm font-semibold tracking-wider text-[#D5A84B]">
            CUSTOMER ACCOUNT
          </p>

          <h2 className="mt-3 text-3xl font-bold">
            Welcome, {profile.full_name || "Customer"}
          </h2>

          <p className="mt-3 break-all text-sm text-gray-300">
            {email}
          </p>

          <p className="mt-5 text-sm leading-6 text-gray-400">
            View your orders and follow their progress from your account.
          </p>
        </section>

        <section className="my-8 grid gap-4 sm:grid-cols-3">

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Total Orders</p>
            <p className="mt-2 text-3xl font-bold text-[#10233B]">
              {customerOrders.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Pending Orders</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Verified Payments</p>
            <p className="mt-2 text-xl font-bold text-green-700">
              {formatMoney(paidTotal)}
            </p>
          </div>

        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">

          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-xl font-bold">
                My Orders
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Your latest orders placed while signed in.
              </p>
            </div>

            <Link
              href="/shop"
              className="rounded-lg bg-[#D5A84B] px-5 py-3 text-center text-sm font-semibold text-[#071426] hover:bg-[#E6BD68]"
            >
              Browse Products
            </Link>
          </div>

          {customerOrders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 py-14 text-center">
              <div className="text-5xl">🛍️</div>

              <h4 className="mt-4 font-semibold">
                No Account Orders Yet
              </h4>

              <p className="mt-2 text-sm text-gray-500">
                Your orders placed while signed in will appear here.
              </p>

              <Link
                href="/shop"
                className="mt-5 inline-block text-sm font-semibold text-[#B58A36] hover:underline"
              >
                Start Shopping →
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {customerOrders.map((order) => (
                <article
                  key={order.id}
                  className="rounded-xl border border-gray-200 p-4 sm:p-5"
                >

                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                    <div>
                      <p className="break-all font-bold text-[#B58A36]">
                        {order.order_number}
                      </p>

                      <p className="mt-2 text-xs text-gray-500">
                        {formatDate(order.created_at)}
                      </p>

                      <p className="mt-2 text-xs text-gray-500">
                        {order.delivery_method === "pickup"
                          ? "Shop Pickup"
                          : "Islandwide Delivery"}
                      </p>

                      <span
                        className={`mt-3 inline-block rounded-full px-3 py-1 text-[10px] font-bold ${statusStyle(order.order_status)}`}
                      >
                        {order.order_status.replaceAll("_", " ").toUpperCase()}
                      </span>
                    </div>

                    <div className="flex flex-col gap-3 sm:items-end">
                      <p className="text-lg font-bold">
                        {formatMoney(order.total_amount)}
                      </p>

                      <p className="text-xs text-gray-500">
                        Payment: {order.payment_status.replaceAll("_", " ")}
                      </p>

                      <Link
                        href="/track-order"
                        className="rounded-lg border border-[#D5A84B] px-4 py-2 text-center text-xs font-semibold text-[#10233B] hover:bg-[#D5A84B]/10"
                      >
                        Track Order
                      </Link>
                    </div>

                  </div>

                </article>
              ))}
            </div>
          )}

        </section>

      </div>

      <footer className="bg-[#071426] px-5 py-8 text-center text-xs text-gray-500">
        © 2026 Pradeep Radio Electronics & Sasandi Enterprises.
        All rights reserved.
      </footer>

    </main>
  );
}
