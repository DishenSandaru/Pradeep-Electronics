"use client";

import Link from "next/link";
import StoreShell from "@/components/storefront/StoreShell";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleUpdatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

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
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        throw error;
      }

      setSuccessMessage("Password updated successfully. Redirecting to login...");
      setPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        router.replace("/account/login");
        router.refresh();
      }, 1200);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not update password. Please request a new reset link."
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
              Reset Password
            </h1>
            <p className="mt-2 text-sm text-dim">
              Enter a new password for your account.
            </p>
          </div>

          <div className="sf-card p-7 sm:p-9">
            <form onSubmit={handleUpdatePassword} className="space-y-5">
              <div>
                <label htmlFor="newPassword" className="mb-2 block text-sm text-mist">
                  New Password *
                </label>
                <input
                  id="newPassword"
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
                <label htmlFor="confirmNewPassword" className="mb-2 block text-sm text-mist">
                  Confirm New Password *
                </label>
                <input
                  id="confirmNewPassword"
                  required
                  type="password"
                  minLength={10}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Enter new password again"
                  autoComplete="new-password"
                  className="sf-input"
                />
              </div>

              {errorMessage && (
                <div role="alert" className="sf-notice sf-notice-bad p-3 text-sm text-bad">
                  {errorMessage}
                </div>
              )}

              {successMessage && (
                <div role="status" className="sf-notice sf-notice-ok p-3 text-sm text-ok">
                  {successMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="sf-btn sf-btn-gold w-full"
              >
                {loading ? "Updating Password..." : "Update Password"}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-dim">
              <Link
                href="/account/login"
                className="font-semibold text-gold-light hover:underline"
              >
                Back to Customer Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </StoreShell>
  );
}