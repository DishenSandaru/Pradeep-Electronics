
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function CustomerRegisterPage() {
  const router = useRouter();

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
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=/account`,
        },
      });

      if (error) throw error;

      if (data.session) {
        router.replace("/account");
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
    <main className="flex min-h-screen items-center justify-center bg-[#071426] px-5 py-12 text-white">

      <div className="w-full max-w-md">

        <div className="mb-8 text-center">
          <Link href="/" className="inline-block">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D5A84B] text-2xl font-bold text-[#071426]">
              PR
            </div>

            <h1 className="mt-5 text-xl font-bold">
              PRADEEP RADIO ELECTRONICS
            </h1>

            <p className="mt-1 text-xs text-gray-400">
              & SASANDI ENTERPRISES
            </p>
          </Link>

          <h2 className="mt-7 text-2xl font-bold">
            Create Your Account
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Register to manage your orders and shopping experience.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#10233B] p-7 sm:p-9">

          {successMessage ? (
            <div className="rounded-xl border border-green-500/20 bg-green-500/10 p-5">
              <div className="text-2xl">✓</div>

              <h3 className="mt-3 font-semibold text-green-300">
                Check Your Email
              </h3>

              <p className="mt-2 text-sm leading-6 text-gray-300">
                {successMessage}
              </p>

              <Link
                href="/account/login"
                className="mt-5 inline-block text-sm font-semibold text-[#D5A84B] hover:underline"
              >
                Go to Customer Login →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-5">

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Full Name *
                </label>

                <input
                  required
                  maxLength={100}
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Email Address *
                </label>

                <input
                  required
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Password *
                </label>

                <input
                  required
                  type="password"
                  minLength={10}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 10 characters"
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Confirm Password *
                </label>

                <input
                  required
                  type="password"
                  minLength={10}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Enter password again"
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>

              {errorMessage && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#D5A84B] px-4 py-3 font-semibold text-[#071426] transition hover:bg-[#E6BD68] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Creating Account..." : "Create Account"}
              </button>

            </form>
          )}

          {!successMessage && (
            <p className="mt-7 text-center text-sm text-gray-400">
              Already have an account?{" "}
              <Link
                href="/account/login"
                className="font-semibold text-[#D5A84B] hover:underline"
              >
                Sign In
              </Link>
            </p>
          )}

        </div>

        <p className="mt-7 text-center text-xs text-gray-500">
          © 2026 Pradeep Radio Electronics & Sasandi Enterprises
        </p>

      </div>
    </main>
  );
}
