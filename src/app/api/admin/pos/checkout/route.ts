import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PosItemInput = {
  productId: string;
  quantity: number;
};

function checkOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (!origin) return false;
  if (configuredUrl) {
    try {
      return origin === new URL(configuredUrl).origin;
    } catch {
      return false;
    }
  }
  return origin === request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  if (!checkOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return NextResponse.json(
      { error: "A JSON request is required." },
      { status: 415 }
    );
  }

  let createdOrderId: string | null = null;
  let userClient: Awaited<ReturnType<typeof createClient>> | null = null;

  try {
    // 1. Verify authenticated admin/staff user
    userClient = await createClient();
    const { data: claimsData, error: claimsError } =
      await userClient.auth.getClaims();
    const userId = claimsData?.claims?.sub;

    if (claimsError || !userId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { data: profile, error: profileError } = await userClient
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();

    if (
      profileError ||
      !profile ||
      !["owner", "admin"].includes(profile.role)
    ) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    // 2. Parse & validate payload
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid POS checkout payload." },
        { status: 400 }
      );
    }

    const customerName =
      String(body.customerName ?? "Walk-in Customer").trim() ||
      "Walk-in Customer";
    const rawPhone = String(body.customerPhone ?? "").trim();
    const customerPhone =
      rawPhone && rawPhone !== "0000000000" ? rawPhone : null;
    const customerNote = String(body.customerNote ?? "").trim();
    const cashReceived = Number(body.cashReceived);

    if (customerName.length > 120) {
      return NextResponse.json(
        { error: "Customer name is too long." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(cashReceived) || cashReceived < 0) {
      return NextResponse.json(
        { error: "Enter a valid cash received amount." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(body.items) ||
      body.items.length < 1 ||
      body.items.length > 50
    ) {
      return NextResponse.json(
        { error: "Cart must contain between 1 and 50 items." },
        { status: 400 }
      );
    }

    const parsedItems: PosItemInput[] = body.items.map((raw: unknown) => {
      if (!raw || typeof raw !== "object") {
        throw new Error("Invalid item in POS cart.");
      }
      const row = raw as Record<string, unknown>;
      const productId = String(row.productId ?? "");
      const quantity = Number(row.quantity);

      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          productId
        ) ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 999
      ) {
        throw new Error("Invalid product ID or quantity.");
      }

      return { productId, quantity };
    });

    const uniqueIds = new Set(parsedItems.map((i) => i.productId));
    if (uniqueIds.size !== parsedItems.length) {
      return NextResponse.json(
        { error: "Duplicate products found in POS cart." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // 3. Fetch authoritative product prices & details from DB
    const productIds = parsedItems.map((i) => i.productId);
    const { data: dbProducts, error: productsError } = await admin
      .from("products")
      .select("id, name, sku, price, pricing_mode, is_active")
      .in("id", productIds);

    if (productsError) throw productsError;

    const productMap = new Map((dbProducts ?? []).map((p) => [p.id, p]));

    let subtotal = 0;
    const receiptItems = parsedItems.map((item) => {
      const p = productMap.get(item.productId);
      if (
        !p ||
        !p.is_active ||
        p.pricing_mode !== "fixed" ||
        p.price === null
      ) {
        throw new Error("One or more selected products are unavailable.");
      }
      const unitPrice = Number(p.price);
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;

      return {
        product_id: p.id,
        name: p.name,
        sku: p.sku,
        quantity: item.quantity,
        unitPrice,
        lineTotal,
      };
    });

    const totalAmount = subtotal;

    if (cashReceived < totalAmount) {
      return NextResponse.json(
        {
          error: `Cash received (${cashReceived.toFixed(2)}) is less than total (${totalAmount.toFixed(2)}).`,
        },
        { status: 400 }
      );
    }

    const balance = Number((cashReceived - totalAmount).toFixed(2));

    // 4. Create walk-in order via existing RPC using authenticated admin session
    const rpcItems = parsedItems.map((i) => ({
      product_id: i.productId,
      quantity: i.quantity,
    }));

    const { data: createdOrder, error: createError } = await userClient.rpc(
      "create_admin_order",
      {
        p_customer_name: customerName,
        p_customer_phone: customerPhone ?? "",
        p_customer_email: null,
        p_order_source: "admin",
        p_delivery_method: "pickup",
        p_delivery_address: {},
        p_customer_note:
          customerNote ||
          `POS Cash Sale | Cash: ${cashReceived} | Bal: ${balance}`,
        p_delivery_fee: 0,
        p_payment_method: null,
        p_items: rpcItems,
      }
    );

    if (createError) {
      throw new Error(`create_admin_order failed: ${createError.message}`);
    }

    const orderRecord = Array.isArray(createdOrder)
      ? createdOrder[0]
      : createdOrder;
    const orderId =
      typeof orderRecord === "string"
        ? orderRecord
        : (orderRecord?.order_id ?? orderRecord?.id ?? null);

    createdOrderId = orderId;

    // 5. Reserve / deduct stock immediately for walk-in counter sale
    if (orderId) {
      const { error: reserveError } = await userClient.rpc(
        "confirm_order_and_reserve_stock",
        { p_order_id: orderId }
      );
      if (reserveError) {
        throw new Error(
          `Order created, but stock reservation failed: ${reserveError.message}`
        );
      }

      // Mark POS cash sale as paid if your RLS/schema allows (safe best-effort)
      await admin
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("id", orderId);

      // Record cash payment entry if payments table exists (safe best-effort)
      await admin.from("payments").insert({
        order_id: orderId,
        amount: totalAmount,
        method: "cash",
        status: "paid",
      });
    }

    return NextResponse.json(
      {
        success: true,
        order: {
          id: orderId,
          order_number:
            (typeof orderRecord === "object" && orderRecord?.order_number) ||
            `POS-${Date.now().toString().slice(-6)}`,
          created_at: new Date().toISOString(),
          customer_name: customerName,
          customer_phone: customerPhone,
          items: receiptItems,
          subtotal,
          delivery_fee: 0,
          total_amount: totalAmount,
          cash_received: cashReceived,
          balance,
        },
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    // Best-effort rollback so failed stock reservations don't leave orphan pending orders
    if (createdOrderId && userClient) {
      await userClient.rpc("cancel_order_and_release_stock", {
        p_order_id: createdOrderId,
      });
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not complete POS sale.",
      },
      { status: 400 }
    );
  }
}