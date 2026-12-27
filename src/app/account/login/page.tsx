"use client";

import Link from "next/link";
import StoreShell from "@/components/storefront/StoreShell";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function getSafeNextPath(rawNext: string | null) {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return null;
  }
  return rawNext;
}

function CustomerLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const requestedNext = getSafeNextPath(searchParams.get("next"));
  const registerHref = requestedNext
    ? `/account/register?next=${encodeURIComponent(requestedNext)}`
    : "/account/register";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [showForgotForm, setShowForgotForm] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setErrorMessage("");
    setInfoMessage("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error || !data.user) {
        throw new Error("Invalid email address or password.");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        throw new Error("Your account profile could not be found.");
      }

      if (profile.role === "customer") {
        router.replace(requestedNext || "/account");
      } else if (["owner", "admin", "staff"].includes(profile.role)) {
        router.replace("/admin");
      } else {
        await supabase.auth.signOut();
        throw new Error("Your account does not have access.");
      }

      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setResetLoading(true);
    setErrorMessage("");
    setInfoMessage("");

    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        throw new Error("Please enter your email address first.");
      }

      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/confirm?next=${encodeURIComponent(
        "/account/reset-password"
      )}`;

      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo,
      });

      if (error) {
        throw error;
      }

      setInfoMessage(
        "Password reset link sent. Check your email inbox (and spam folder) to set a new password."
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not send password reset email."
      );
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <StoreShell>
      <div className="sf-glow flex justify-center px-4 py-14 sm:py-20">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <h1 className="sf-display text-3xl">
              Customer Login
            </h1>
            <p className="mt-2 text-sm text-dim">
              {requestedNext === "/checkout"
                ? "Sign in to complete your order."
                : "Sign in to access your customer account."}
            </p>
          </div>

          <div className="sf-card p-7 sm:p-9">
            {showForgotForm ? (
              <form onSubmit={handleForgotPassword} className="space-y-5">
                <div>
                  <label htmlFor="resetEmail" className="mb-2 block text-sm text-mist">
                    Account Email Address
                  </label>
                  <input
                    id="resetEmail"
                    required
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Enter your registered email"
                    autoComplete="email"
                    className="sf-input"
                  />
                </div>

                {errorMessage && (
                  <div role="alert" className="sf-notice sf-notice-bad p-3 text-sm text-bad">
                    {errorMessage}
                  </div>
                )}

                {infoMessage && (
                  <div role="status" className="sf-notice sf-notice-ok p-3 text-sm text-ok">
                    {infoMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={resetLoading}
                  className="sf-btn sf-btn-gold w-full"
                >
                  {resetLoading ? "Sending Link..." : "Send Reset Link"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowForgotForm(false);
                    setErrorMessage("");
                    setInfoMessage("");
                  }}
                  className="w-full text-center text-sm text-mist hover:text-gold-light"
                >
                  ← Back to Sign In
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label htmlFor="email" className="mb-2 block text-sm text-mist">
                    Email Address
                  </label>
                  <input
                    id="email"
                    required
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Enter your email"
                    autoComplete="username"
                    className="sf-input"
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label htmlFor="password" className="text-sm text-mist">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotForm(true);
                        setErrorMessage("");
                        setInfoMessage("");
                      }}
                      className="text-xs font-medium text-gold-light hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    id="password"
                    required
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="sf-input"
                  />
                </div>

                {errorMessage && (
                  <div role="alert" className="sf-notice sf-notice-bad p-3 text-sm text-bad">
                    {errorMessage}
                  </div>
                )}

                {infoMessage && (
                  <div role="status" className="sf-notice sf-notice-ok p-3 text-sm text-ok">
                    {infoMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="sf-btn sf-btn-gold w-full"
                >
                  {loading ? "Signing In..." : "Sign In"}
                </button>
              </form>
            )}

            <p className="mt-7 text-center text-sm text-dim">
              Don&apos;t have an account?{" "}
              <Link
                href={registerHref}
                className="font-semibold text-gold-light hover:underline"
              >
                Create Account
              </Link>
            </p>
          </div>

          <div className="mt-6 text-center">
            <Link
              href="/admin/login"
              className="text-xs text-mist hover:text-gold-light"
            >
              Business Admin Login
            </Link>
          </div>
        </div>
      </div>
    </StoreShell>
  );
}

export default function CustomerLoginPage() {
  return (
    <Suspense
      fallback={
        <StoreShell>
          <div className="flex justify-center px-4 py-20 text-sm text-mist">
            Loading login...
          </div>
        </StoreShell>
      }
    >
      <CustomerLoginContent />
    </Suspense>
  );
}