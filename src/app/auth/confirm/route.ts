import { type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_NEXT_PATHS = new Set([
  "/account",
  "/checkout",
  "/account/reset-password",
  "/admin/accept-invite",
]);

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const code = searchParams.get("code");

  const isInvite = type === "invite";
  const isRecovery = type === "recovery";

  const requestedNext = searchParams.get("next");

  let next = "/account";
  if (isInvite || requestedNext === "/admin/accept-invite") {
    next = "/admin/accept-invite";
  } else if (isRecovery) {
    next = "/account/reset-password";
  } else if (requestedNext && ALLOWED_NEXT_PATHS.has(requestedNext)) {
    next = requestedNext;
  }

  const errorDestination = isInvite
    ? "/admin/login?inviteError=expired"
    : "/account/login?error=confirmation";

  const supabase = await createClient();

  let verificationError: Error | null = null;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    verificationError = error;
  } else if (
    tokenHash &&
    (type === "email" || type === "invite" || type === "recovery")
  ) {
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