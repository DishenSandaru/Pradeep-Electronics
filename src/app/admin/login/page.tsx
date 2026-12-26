
"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSafeAdminPath } from "@/lib/admin-navigation";
import { createClient } from "@/lib/supabase/client";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeAdminPath(searchParams.get("next"));
  const isPosLogin = nextPath.split(/[?#]/, 1)[0] === "/admin/pos";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setErrorMessage("");

    const supabase = createClient();

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        setErrorMessage("Invalid email address or password.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      const allowedRoles = isPosLogin
        ? ["owner", "admin"]
        : ["owner", "admin", "staff"];

      if (
        profileError ||
        !profile ||
        !allowedRoles.includes(profile.role)
      ) {
        await supabase.auth.signOut();
        setErrorMessage("You do not have permission to access the admin panel.");
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#071426] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">

        <div className="text-center mb-9">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D5A84B] text-2xl font-bold text-[#071426]">
            PR
          </div>

          <h1 className="text-2xl font-bold tracking-wide text-white">
            PRADEEP RADIO ELECTRONICS
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Business Administration Panel
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#10233B] p-7 shadow-2xl sm:p-9">

          <div className="mb-7">
            <h2 className="text-2xl font-semibold text-white">
              Admin Login
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Sign in to manage your business.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Email Address
              </label>

              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-white outline-none transition focus:border-[#D5A84B]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Password
              </label>

              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-white outline-none transition focus:border-[#D5A84B]"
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
              className="w-full rounded-lg bg-[#D5A84B] px-4 py-3 font-semibold text-[#071426] transition hover:bg-[#E6BD68] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>

          </form>

          <p className="mt-7 text-center text-xs text-gray-500">
            Authorized personnel only.
          </p>

        </div>

        <p className="mt-7 text-center text-xs text-gray-500">
          © 2026 Pradeep Radio Electronics & Sasandi Enterprises
        </p>

      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#071426]" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
