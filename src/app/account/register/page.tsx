"use client";

import Link from "next/link";
import StoreShell from "@/components/storefront/StoreShell";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function getSafeNextPath(rawNext: string | null) {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/account";
  }
  return rawNext;
}

function CustomerRegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const nextPath = getSafeNextPath(searchParams.get("next"));
  const loginHref =
    nextPath === "/account"
      ? "/account/login"
      : `/account/login?next=${encodeURIComponent(nextPath)}`;

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (fullName.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }

    if (password.length < 10) {
      setErrorMessage("Password must contain at least 10 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(
            nextPath
          )}`,
        },
      });

      if (error) throw error;

      if (data.session) {
        router.replace(nextPath);
        router.refresh();
        return;
      }

      setSuccessMessage(
        "Your registration request was submitted. Please check your email and confirm your address before logging in."
      );

      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <StoreShell>
      <div className="sf-glow flex justify-center px-4 py-14 sm:py-20">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <h1 className="sf-display text-3xl">
              Create Your Account
            </h1>
            <p className="mt-2 text-sm text-dim">
              Register to manage your orders and shopping experience.
            </p>
          </div>

          <div className="sf-card p-7 sm:p-9">
            {successMessage ? (
              <div className="sf-notice sf-notice-ok p-5">
                <div className="text-2xl">✓</div>
                <h2 className="mt-3 font-semibold text-ok">
                  Check Your Email
                </h2>
                <p className="mt-2 text-sm leading-6 text-mist">
                  {successMessage}
                </p>
                <Link
                  href={loginHref}
                  className="mt-5 inline-block text-sm font-semibold text-gold-light hover:underline"
                >
                  Go to Customer Login →
                </Link>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-5">
                <div>
                  <label htmlFor="fullName" className="mb-2 block text-sm text-mist">
                    Full Name *
                  </label>
                  <input
                    id="fullName"
                    required
                    maxLength={100}
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    className="sf-input"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="mb-2 block text-sm text-mist">
                    Email Address *
                  </label>
                  <input
                    id="email"
                    required
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Enter your email"
                    autoComplete="email"
                    className="sf-input"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="mb-2 block text-sm text-mist">
                    Password *
                  </label>
                  <input
                    id="password"
                    required
                    type="password"
                    minLength={10}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 10 characters"
                    autoComplete="new-password"
                    className="sf-input"
                  />
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="mb-2 block text-sm text-mist">
                    Confirm Password *
                  </label>
                  <input
                    id="confirmPassword"
                    required
                    type="password"
                    minLength={10}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Enter password again"
                    autoComplete="new-password"
                    className="sf-input"
                  />
                </div>

                {errorMessage && (
                  <div role="alert" className="sf-notice sf-notice-bad p-3 text-sm text-bad">
                    {errorMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="sf-btn sf-btn-gold w-full"
                >
                  {loading ? "Creating Account..." : "Create Account"}
                </button>
              </form>
            )}

            {!successMessage && (
              <p className="mt-7 text-center text-sm text-dim">
                Already have an account?{" "}
                <Link
                  href={loginHref}
                  className="font-semibold text-gold-light hover:underline"
                >
                  Sign In
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </StoreShell>
  );
}

export default function CustomerRegisterPage() {
  return (
    <Suspense
      fallback={
        <StoreShell>
          <div className="flex justify-center px-4 py-20 text-sm text-mist">
            Loading registration...
          </div>
        </StoreShell>
      }
    >
      <CustomerRegisterContent />
    </Suspense>
  );
}