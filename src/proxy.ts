import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public pages වලට Supabase session check එක skip කරනවා (speed එක වැඩි කරන්න)
  if (
    pathname.startsWith("/cart") ||
    pathname.startsWith("/shop") ||
    pathname.startsWith("/product")
  ) {
    return NextResponse.next();
  }

  return await updateSession(request);
}

// Auth/session අවශ්‍ය වෙන routes වලට විතරක් proxy එක run කරනවා
export const config = {
  matcher: [
    "/account/:path*",
    "/admin/:path*",
    "/checkout/:path*",
    "/api/:path*",
  ],
};