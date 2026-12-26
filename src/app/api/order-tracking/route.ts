
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");

  if (digits.startsWith("0")) {
    return `94${digits.slice(1)}`;
  }

  return digits;
}

function validOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (!origin || !siteUrl) return false;

  try {
    return origin === new URL(siteUrl).origin;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!validOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request. Please refresh and try again." },
      { status: 403 }
    );
  }

  if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
    return NextResponse.json(
      { error: "Invalid request format." },
      { status: 415 }
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);

  if (contentLength > 5000) {
    return NextResponse.json(
      { error: "Request is too large." },
      { status: 413 }
    );
  }

  try {
    const body = await request.json();

    const orderNumber = String(body.orderNumber ?? "")
      .trim()
      .toUpperCase();

    const phone = String(body.phone ?? "").trim();
    const normalizedPhone = normalizePhone(phone);

    if (!/^PRE-[A-F0-9]{10}$/.test(orderNumber)) {
      return NextResponse.json(
        { error: "Enter a valid order number and phone number." },
        { status: 400 }
      );
    }

    if (normalizedPhone.length < 9 || normalizedPhone.length > 15) {
      return NextResponse.json(
        { error: "Enter a valid phone number." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Retrieve the order using the server-only Supabase client.
    const { data: order, error: orderError } = await admin
      .from("orders")
      .select(`
        id,
        order_number,
        customer_phone,
        order_status,
        delivery_method,
        payment_method,
        payment_status,
        subtotal,
        delivery_fee,
        total_amount,
        created_at,
        updated_at
      `)
      .eq("order_number", orderNumber)
      .maybeSingle();

    if (orderError) {
      throw orderError;
    }

    // Use the same message whether the order is missing
    // or the phone number does not match.
    if (
      !order ||
      normalizePhone(order.customer_phone) !== normalizedPhone
    ) {
      return NextResponse.json(
        { error: "Order not found or the phone number does not match." },
        { status: 404 }
      );
    }

    const { data: items, error: itemsError } = await admin
      .from("order_items")
      .select(`
        product_name,
        product_sku,
        quantity,
        unit_price,
        line_total
      `)
      .eq("order_id", order.id);

    if (itemsError) {
      throw itemsError;
    }

    // Do not expose database IDs, phone numbers, email addresses,
    // delivery addresses or other unnecessary customer information.
    return NextResponse.json(
      {
        success: true,
        order: {
          order_number: order.order_number,
          order_status: order.order_status,
          delivery_method: order.delivery_method,
          payment_method: order.payment_method,
          payment_status: order.payment_status,
          subtotal: order.subtotal,
          delivery_fee: order.delivery_fee,
          total_amount: order.total_amount,
          created_at: order.created_at,
          updated_at: order.updated_at,
          items: items ?? [],
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, private",
        },
      }
    );
  } catch (error) {
    console.error("Order tracking error:", error);

    return NextResponse.json(
      { error: "Could not retrieve order details. Please try again." },
      { status: 500 }
    );
  }
}
