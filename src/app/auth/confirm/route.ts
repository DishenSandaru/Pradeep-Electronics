
import { type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const code = searchParams.get("code");

  const isInvite = type === "invite";

  // Only allow known internal destinations.
  const requestedNext = searchParams.get("next");

  const next =
    requestedNext === "/admin/accept-invite" || isInvite
      ? "/admin/accept-invite"
      : "/account";

  const errorDestination = isInvite
    ? "/admin/login?inviteError=expired"
    : "/account/login?error=confirmation";

  const supabase = await createClient();

  let verificationError: Error | null = null;

  // PKCE confirmation flow using an authorization code.
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    verificationError = error;
  } else if (
    tokenHash &&
    (type === "email" || type === "invite")
  ) {
    // Token-hash confirmation flow.
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    });

    verificationError = error;
  } else {
    verificationError = new Error("Invalid confirmation link.");
  }

  if (verificationError) {
    return NextResponse.redirect(
      new URL(errorDestination, request.url)
    );
  }

  return NextResponse.redirect(
    new URL(next, request.url)
  );
}
