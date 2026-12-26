
import Link from "next/link";
import Icon from "@/components/storefront/Icon";
import StoreShell from "@/components/storefront/StoreShell";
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
      return "bg-[rgba(240,198,116,0.12)] text-warn";
    case "confirmed":
    case "processing":
      return "bg-[rgba(216,203,184,0.12)] text-info";
    case "shipped":
    case "ready_for_pickup":
      return "bg-[rgba(216,203,184,0.12)] text-info";
    case "delivered":
      return "bg-[rgba(134,217,168,0.12)] text-ok";
    case "cancelled":
      return "bg-[rgba(255,167,156,0.12)] text-bad";
    default:
      return "bg-raised text-mist";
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
    <StoreShell>


      <div className="mx-auto max-w-6xl px-5 py-10 sm:py-14">

        <section className="sf-card flex flex-col gap-6 p-7 sm:flex-row sm:items-start sm:justify-between sm:p-9">
          <div className="min-w-0">

          <h1 className="mt-3 sf-display text-3xl">
            Welcome, {profile.full_name || "Customer"}
          </h1>

          <p className="mt-3 break-all text-sm text-mist">
            {email}
          </p>

          <p className="mt-5 text-sm leading-6 text-dim">
            View your orders and follow their progress from your account.
          </p>
        </div>
          <AccountLogoutButton />
        </section>

        <section className="my-8 grid gap-4 sm:grid-cols-3">

          <div className="border border-line bg-panel p-5">
            <p className="text-sm text-mist">Total Orders</p>
            <p className="sf-display text-3xl text-snow">
              {customerOrders.length}
            </p>
          </div>

          <div className="border border-line bg-panel p-5">
            <p className="text-sm text-mist">Pending Orders</p>
            <p className="sf-display text-3xl text-warn">
              {pendingCount}
            </p>
          </div>

          <div className="border border-line bg-panel p-5">
            <p className="text-sm text-mist">Verified Payments</p>
            <p className="mt-2 text-xl font-bold text-ok">
              {formatMoney(paidTotal)}
            </p>
          </div>

        </section>

        <section className="sf-card p-5 sm:p-7">

          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold">
                My Orders
              </h2>

              <p className="mt-2 text-sm text-mist">
                Your latest orders placed while signed in.
              </p>
            </div>

            <Link
              href="/shop"
              className="sf-btn sf-btn-gold"
            >
              Browse Products
            </Link>
          </div>

          {customerOrders.length === 0 ? (
            <div className="border border-dashed border-[#6b6253] py-14 text-center">
              <Icon name="box" className="mx-auto h-12 w-12 text-dim" />

              <h3 className="mt-4 font-semibold">
                No Account Orders Yet
              </h3>

              <p className="mt-2 text-sm text-mist">
                Your orders placed while signed in will appear here.
              </p>

              <Link
                href="/shop"
                className="mt-5 inline-block text-sm font-semibold text-gold-light hover:underline"
              >
                Start Shopping →
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {customerOrders.map((order) => (
                <article
                  key={order.id}
                  className="border border-line p-4 sm:p-5"
                >

                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                    <div>
                      <p className="break-all font-bold text-gold-light">
                        {order.order_number}
                      </p>

                      <p className="mt-2 text-xs text-mist">
                        {formatDate(order.created_at)}
                      </p>

                      <p className="mt-2 text-xs text-mist">
                        {order.delivery_method === "pickup"
                          ? "Shop Pickup"
                          : "Islandwide Delivery"}
                      </p>

                      <span
                        className={`mt-3 inline-block px-3 py-1 text-xs font-bold ${statusStyle(order.order_status)}`}
                      >
                        {order.order_status.replaceAll("_", " ").toUpperCase()}
                      </span>
                    </div>

                    <div className="flex flex-col gap-3 sm:items-end">
                      <p className="text-lg font-bold">
                        {formatMoney(order.total_amount)}
                      </p>

                      <p className="text-xs text-mist">
                        Payment: {order.payment_status.replaceAll("_", " ")}
                      </p>

                      <Link
                        href="/track-order"
                        className="sf-btn sf-btn-line"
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


    </StoreShell>
  );
}
