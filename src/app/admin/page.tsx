
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminLogoutButton from "./AdminLogoutButton";

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 0,
  }).format(value);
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
      return "bg-amber-500/10 text-amber-300";
    case "confirmed":
    case "processing":
      return "bg-blue-500/10 text-blue-300";
    case "shipped":
    case "ready_for_pickup":
      return "bg-purple-500/10 text-purple-300";
    case "delivered":
      return "bg-green-500/10 text-green-300";
    case "cancelled":
      return "bg-red-500/10 text-red-300";
    default:
      return "bg-gray-500/10 text-gray-300";
  }
}

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  // Check authenticated user
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (!userId) {
    redirect("/admin/login");
  }

  // Check user role
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", userId)
    .maybeSingle();

  const allowedRoles = ["owner", "admin", "staff"];

  if (
    profileError ||
    !profile ||
    !allowedRoles.includes(profile.role)
  ) {
    redirect("/admin/login");
  }

  // Load dashboard information from Supabase
  const [
    productsResult,
    activeProductsResult,
    categoriesResult,
    ordersResult,
    pendingOrdersResult,
    paymentsResult,
    inventoryResult,
    recentOrdersResult,
  ] = await Promise.all([
    supabase
      .from("products")
      .select("id", { count: "exact", head: true }),

    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),

    supabase
      .from("categories")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),

    supabase
      .from("orders")
      .select("id", { count: "exact", head: true }),

    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("order_status", "pending"),

    supabase
      .from("payments")
      .select("amount")
      .eq("payment_status", "paid"),

    supabase
      .from("inventory")
      .select("stock_quantity, low_stock_threshold"),

    supabase
      .from("orders")
      .select(
        "id, order_number, customer_name, order_status, total_amount, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  // Stop if the database returned an error
  if (productsResult.error) throw new Error(productsResult.error.message);
  if (activeProductsResult.error) throw new Error(activeProductsResult.error.message);
  if (categoriesResult.error) throw new Error(categoriesResult.error.message);
  if (ordersResult.error) throw new Error(ordersResult.error.message);
  if (pendingOrdersResult.error) throw new Error(pendingOrdersResult.error.message);
  if (paymentsResult.error) throw new Error(paymentsResult.error.message);
  if (inventoryResult.error) throw new Error(inventoryResult.error.message);
  if (recentOrdersResult.error) throw new Error(recentOrdersResult.error.message);

  const totalProducts = productsResult.count ?? 0;
  const activeProducts = activeProductsResult.count ?? 0;
  const totalCategories = categoriesResult.count ?? 0;
  const totalOrders = ordersResult.count ?? 0;
  const pendingOrders = pendingOrdersResult.count ?? 0;

  const inventoryRows = inventoryResult.data ?? [];

  const totalStockUnits = inventoryRows.reduce(
    (sum, item) => sum + item.stock_quantity,
    0
  );

  const lowStockCount = inventoryRows.filter(
    (item) =>
      item.stock_quantity > 0 &&
      item.stock_quantity <= item.low_stock_threshold
  ).length;

  const outOfStockCount = inventoryRows.filter(
    (item) => item.stock_quantity === 0
  ).length;

  const paidPayments = paymentsResult.data ?? [];

  const totalPaidRevenue = paidPayments.reduce(
    (sum, payment) => sum + Number(payment.amount),
    0
  );

  const isOwnerOrAdmin = ["owner", "admin"].includes(profile.role);

  const managementCards = [
    {
      title: "Products",
      description: "Add, edit and manage electronics products.",
      value: `${activeProducts} Active`,
      extra: `${totalProducts} total products`,
      icon: "📦",
      href: "/admin/products",
    },
    {
      title: "Categories",
      description: "Organize products into store categories.",
      value: `${totalCategories} Active`,
      extra: "Manage product categories",
      icon: "🗂️",
      href: "/admin/categories",
    },
    {
      title: "Inventory",
      description: "Monitor stock and update inventory.",
      value: `${totalStockUnits} Units`,
      extra: `${lowStockCount} low stock · ${outOfStockCount} out of stock`,
      icon: "🏷️",
      href: "/admin/inventory",
    },
    {
      title: "Orders",
      description: "Manage website, WhatsApp and shop orders.",
      value: `${totalOrders} Orders`,
      extra: `${pendingOrders} awaiting confirmation`,
      icon: "🛒",
      href: "/admin/orders",
    },
    {
      title: "Payments",
      description: "Review and verify customer payments.",
      value: formatMoney(totalPaidRevenue),
      extra: `${paidPayments.length} verified payment records`,
      icon: "💳",
      href: "/admin/payments",
    },
    {
      title: "Customers",
      description: "View customer contacts and order history.",
      value: "Customer Directory",
      extra: "View customer information",
      icon: "👥",
      href: "/admin/customers",
    },
  ];

  return (
    <main className="min-h-screen bg-[#071426] text-white">

      {/* Header */}
      <header className="border-b border-white/10 bg-[#10233B]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5">

          <div>
            <h1 className="text-lg font-bold tracking-wide">
              PRADEEP RADIO ELECTRONICS
            </h1>

            <p className="mt-1 text-xs text-gray-400">
              Business Administration Panel
            </p>
          </div>

          <AdminLogoutButton />

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10">

        {/* Welcome */}
        <section className="mb-10">
          <p className="text-sm font-medium text-[#D5A84B]">
            BUSINESS OVERVIEW
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            Welcome, {profile.full_name || "Admin"}
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Manage your electronics business from one place.
          </p>

          <div className="mt-4 inline-flex rounded-full border border-[#D5A84B]/30 bg-[#D5A84B]/10 px-4 py-2 text-xs font-semibold text-[#D5A84B]">
            {profile.role.toUpperCase()} ACCOUNT
          </div>
        </section>

        {/* Key Statistics */}
        <section className="mb-10">
          <h3 className="mb-5 text-xl font-semibold">
            Business Summary
          </h3>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
              <p className="text-sm text-gray-400">Active Products</p>
              <p className="mt-3 text-3xl font-bold text-[#D5A84B]">
                {activeProducts}
              </p>
              <p className="mt-2 text-xs text-gray-500">
                Out of {totalProducts} total products
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
              <p className="text-sm text-gray-400">Total Orders</p>
              <p className="mt-3 text-3xl font-bold text-white">
                {totalOrders}
              </p>
              <p className="mt-2 text-xs text-amber-300">
                {pendingOrders} pending orders
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
              <p className="text-sm text-gray-400">Verified Revenue</p>
              <p className="mt-3 text-2xl font-bold text-green-300">
                {formatMoney(totalPaidRevenue)}
              </p>
              <p className="mt-2 text-xs text-gray-500">
                From verified payment records
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
              <p className="text-sm text-gray-400">Stock Alerts</p>
              <p className="mt-3 text-3xl font-bold text-amber-300">
                {lowStockCount + outOfStockCount}
              </p>
              <p className="mt-2 text-xs text-gray-500">
                {lowStockCount} low · {outOfStockCount} out of stock
              </p>
            </div>

          </div>
        </section>

        {/* Management Navigation */}
        <section className="mb-10">

          <div className="mb-5">
            <h3 className="text-xl font-semibold">
              Management Sections
            </h3>

            <p className="mt-2 text-sm text-gray-400">
              Select a section to manage your store.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {managementCards.map((card) => (
              <Link
                key={card.title}
                href={card.href}
                className="group rounded-xl border border-white/10 bg-[#10233B] p-6 transition hover:-translate-y-1 hover:border-[#D5A84B]/60 hover:bg-[#142B47]"
              >
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-3xl">{card.icon}</span>
                  <span className="text-xl text-gray-500 transition group-hover:translate-x-1 group-hover:text-[#D5A84B]">
                    →
                  </span>
                </div>

                <h4 className="text-lg font-semibold">
                  {card.title}
                </h4>

                <p className="mt-2 text-sm text-gray-400">
                  {card.description}
                </p>

                <p className="mt-5 text-lg font-bold text-[#D5A84B]">
                  {card.value}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {card.extra}
                </p>
              </Link>
            ))}

          </div>
        </section>

        {/* Recent Orders */}
        <section className="rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">

          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold">
                Recent Orders
              </h3>

              <p className="mt-1 text-xs text-gray-400">
                Latest six orders received by your store.
              </p>
            </div>

            <Link
              href="/admin/orders"
              className="text-xs font-medium text-[#D5A84B] hover:underline"
            >
              View All Orders →
            </Link>
          </div>

          {(recentOrdersResult.data ?? []).length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 py-10 text-center">
              <p className="font-medium">No orders yet</p>
              <p className="mt-2 text-sm text-gray-400">
                New customer orders will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">

              {(recentOrdersResult.data ?? []).map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#071426] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-[#D5A84B]">
                      {order.order_number}
                    </p>

                    <p className="mt-1 text-sm">
                      {order.customer_name}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {formatDate(order.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <p className="font-semibold">
                      {formatMoney(Number(order.total_amount))}
                    </p>

                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-semibold ${statusStyle(order.order_status)}`}
                    >
                      {order.order_status.replaceAll("_", " ").toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}

            </div>
          )}

        </section>

        {/* Settings Access */}
        {isOwnerOrAdmin && (
          <section className="mt-7 rounded-xl border border-[#D5A84B]/20 bg-[#10233B] p-5 sm:flex sm:items-center sm:justify-between">
            <div>
              <h3 className="font-semibold">
                Store Configuration
              </h3>

              <p className="mt-1 text-sm text-gray-400">
                Manage payment methods and delivery options.
              </p>
            </div>

            <Link
              href="/admin/settings"
              className="mt-4 inline-flex rounded-lg bg-[#D5A84B] px-5 py-3 text-sm font-semibold text-[#071426] hover:bg-[#E6BD68] sm:mt-0"
            >
              Open Store Settings
            </Link>
          </section>
        )}

        <footer className="mt-10 border-t border-white/10 pt-6 text-center">
          <p className="text-xs text-gray-500">
            © 2026 Pradeep Radio Electronics & Sasandi Enterprises
          </p>
          <p className="mt-1 text-xs text-gray-600">
            Your Trusted Electronics Partner.
          </p>
        </footer>

      </div>
    </main>
  );
}
