import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function checkOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const allowedOrigins = new Set<string>([
    "http://localhost:3000",
    "https://pradeep-electronics-delta.vercel.app",
  ]);

  if (process.env.NEXT_PUBLIC_SITE_URL) {
    try {
      allowedOrigins.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin);
    } catch {
      // Ignore invalid URL
    }
  }

  if (process.env.VERCEL_URL) {
    allowedOrigins.add(`https://${process.env.VERCEL_URL}`);
  }

  return allowedOrigins.has(origin);
}

// GET: Return only settings customers are allowed to see.
export async function GET() {
  try {
    const admin = createAdminClient();

    const { data, error } = await admin
      .from("store_settings")
      .select(
        "bank_transfer_enabled, cod_enabled, delivery_enabled, pickup_enabled, delivery_fee"
      )
      .eq("id", true)
      .single();

    if (error) throw error;

    return NextResponse.json(
      { settings: data },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not load checkout settings.",
      },
      { status: 500 }
    );
  }
}

// POST: Create a pending customer order.
export async function POST(request: NextRequest) {
  if (!checkOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin. Please refresh the page and try again." },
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

  const contentLength = Number(request.headers.get("content-length") ?? 0);

  if (contentLength > 20_000) {
    return NextResponse.json(
      { error: "Checkout request is too large." },
      { status: 413 }
    );
  }

  try {
    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid checkout information." },
        { status: 400 }
      );
    }

    const customerName = String(body.customerName ?? "").trim();
    const customerPhone = String(body.customerPhone ?? "").trim();
    const customerEmail = String(body.customerEmail ?? "").trim();
    const deliveryMethod = body.deliveryMethod;
    const paymentMethod = body.paymentMethod;
    const customerNote = String(body.customerNote ?? "").trim();

    const address =
      body.deliveryAddress &&
      typeof body.deliveryAddress === "object" &&
      !Array.isArray(body.deliveryAddress)
        ? body.deliveryAddress
        : {};

    const deliveryAddress = {
      address: String(address.address ?? "").trim(),
      city: String(address.city ?? "").trim(),
      postalCode: String(address.postalCode ?? "").trim(),
    };

    if (!customerName || customerName.length > 120) {
      return NextResponse.json(
        { error: "Enter a valid customer name." },
        { status: 400 }
      );
    }

    const phoneDigits = customerPhone.replace(/\D/g, "");

    if (phoneDigits.length < 9 || phoneDigits.length > 15) {
      return NextResponse.json(
        { error: "Enter a valid phone number." },
        { status: 400 }
      );
    }

    if (
      customerEmail &&
      (
        customerEmail.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)
      )
    ) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    if (customerNote.length > 500) {
      return NextResponse.json(
        { error: "Your note is too long." },
        { status: 400 }
      );
    }

    if (!["delivery", "pickup"].includes(deliveryMethod)) {
      return NextResponse.json(
        { error: "Choose a valid delivery method." },
        { status: 400 }
      );
    }

    if (deliveryMethod === "delivery") {
      if (
        !deliveryAddress.address ||
        !deliveryAddress.city ||
        deliveryAddress.address.length > 300 ||
        deliveryAddress.city.length > 100 ||
        deliveryAddress.postalCode.length > 20
      ) {
        return NextResponse.json(
          { error: "Enter your delivery address and city." },
          { status: 400 }
        );
      }
    }

    if (!["bank_transfer", "cod"].includes(paymentMethod)) {
      return NextResponse.json(
        { error: "Choose an available payment method." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) {
      return NextResponse.json(
        { error: "Your cart must contain between 1 and 20 products." },
        { status: 400 }
      );
    }

    const items = body.items.map((item: unknown) => {
      if (!item || typeof item !== "object") {
        throw new Error("Invalid product in cart.");
      }

      const row = item as Record<string, unknown>;
      const productId = String(row.productId ?? "");
      const quantity = Number(row.quantity);

      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId) ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 99
      ) {
        throw new Error("A product or quantity in your cart is invalid.");
      }

      return {
        product_id: productId,
        quantity,
      };
    });

    const uniqueIds = new Set(
      items.map(
        (item: { product_id: string; quantity: number }) => item.product_id
      )
    );
    if (uniqueIds.size !== items.length) {
      return NextResponse.json(
        { error: "Your cart contains duplicate product entries." },
        { status: 400 }
      );
    }

    // Verify the optional signed-in customer session.
    // Guest checkout is also supported.
    const userClient = await createClient();
    const { data: claimsData } = await userClient.auth.getClaims();

    const claims = claimsData?.claims;
    const customerId =
      typeof claims?.sub === "string" ? claims.sub : null;

    const verifiedEmail =
      typeof claims?.email === "string"
        ? claims.email
        : customerEmail || null;

    // This privileged client is only used on the server.
    const admin = createAdminClient();

    const { data, error } = await admin.rpc(
      "create_customer_checkout_order",
      {
        p_customer_id: customerId,
        p_customer_name: customerName,
        p_customer_phone: customerPhone,
        p_customer_email: verifiedEmail,
        p_delivery_method: deliveryMethod,
        p_delivery_address:
          deliveryMethod === "delivery" ? deliveryAddress : {},
        p_customer_note: customerNote || null,
        p_payment_method: paymentMethod,
        p_items: items,
      }
    );

    if (error) throw error;

    return NextResponse.json(
      {
        success: true,
        order: data,
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Your order could not be created. Please try again.",
      },
      { status: 400 }
    );
  }
}