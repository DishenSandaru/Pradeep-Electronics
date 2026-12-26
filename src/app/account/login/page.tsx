
"use client";

import Link from "next/link";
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
            Customer Login
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Sign in to access your customer account.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#10233B] p-7 sm:p-9">

          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Email Address
              </label>

              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email"
                autoComplete="username"
                className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Password
              </label>

              <input
                required
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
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
              {loading ? "Signing In..." : "Sign In"}
            </button>

          </form>

          <p className="mt-7 text-center text-sm text-gray-400">
            Don't have an account?{" "}
            <Link
              href="/account/register"
              className="font-semibold text-[#D5A84B] hover:underline"
            >
              Create Account
            </Link>
          </p>

        </div>

        <div className="mt-6 text-center">
          <Link
            href="/admin/login"
            className="text-xs text-gray-500 hover:text-[#D5A84B]"
          >
            Business Admin Login
          </Link>
        </div>

      </div>
    </main>
  );
}
