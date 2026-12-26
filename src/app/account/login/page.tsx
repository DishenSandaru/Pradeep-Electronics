
"use client";

import Link from "next/link";
import StoreShell from "@/components/storefront/StoreShell";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function CustomerLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setErrorMessage("");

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
        router.replace("/account");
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

  return (
    <StoreShell>
      <div className="sf-glow flex justify-center px-4 py-14 sm:py-20">

      <div className="w-full max-w-md">

        <div className="mb-8 text-center">
          <h1 className="sf-display text-3xl">
            Customer Login
          </h1>

          <p className="mt-2 text-sm text-dim">
            Sign in to access your customer account.
          </p>
        </div>

        <div className="sf-card p-7 sm:p-9">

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
              <label htmlFor="password" className="mb-2 block text-sm text-mist">
                Password
              </label>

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

            <button
              type="submit"
              disabled={loading}
              className="sf-btn sf-btn-gold w-full"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>

          </form>

          <p className="mt-7 text-center text-sm text-dim">
            Don&apos;t have an account?{" "}
            <Link
              href="/account/register"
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
