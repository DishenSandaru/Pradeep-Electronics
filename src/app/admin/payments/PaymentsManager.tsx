
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { createClient } from "@/lib/supabase/client";

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  order_status: string;
  payment_method: string | null;
  payment_status: string;
  total_amount: number | string;
};

type Payment = {
  id: string;
  order_id: string;
  payment_method: string;
  payment_status: string;
  amount: number | string;
  transaction_reference: string | null;
  bank_transfer_proof_url: string | null;
  verified_at: string | null;
  created_at: string;
};

function money(value: number | string) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function readable(value: string) {
  return value.replaceAll("_", " ").toUpperCase();
}

export default function PaymentsManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [amount, setAmount] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workingPaymentId, setWorkingPaymentId] = useState<string | null>(null);
  const [openingProofId, setOpeningProofId] = useState<string | null>(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const [orderResult, paymentResult] = await Promise.all([
        supabase
          .from("orders")
          .select(
            "id, order_number, customer_name, customer_phone, order_status, payment_method, payment_status, total_amount"
          )
          .order("created_at", { ascending: false }),

        supabase
          .from("payments")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      if (orderResult.error) throw orderResult.error;
      if (paymentResult.error) throw paymentResult.error;

      setOrders((orderResult.data ?? []) as Order[]);
      setPayments((paymentResult.data ?? []) as Payment[]);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load payments."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const orderMap = useMemo(() => {
    return Object.fromEntries(orders.map((order) => [order.id, order]));
  }, [orders]);

  const eligibleOrders = useMemo(() => {
    const pendingPayments = new Set(
      payments
        .filter((payment) => payment.payment_status === "pending_verification")
        .map((payment) => payment.order_id)
    );

    return orders.filter(
      (order) =>
        order.payment_method === "bank_transfer" &&
        !["pending", "cancelled"].includes(order.order_status) &&
        order.payment_status !== "paid" &&
        !pendingPayments.has(order.id)
    );
  }, [orders, payments]);

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const order = orderMap[payment.order_id];

      const matchesSearch = [
        order?.order_number ?? "",
        order?.customer_name ?? "",
        order?.customer_phone ?? "",
        payment.transaction_reference ?? "",
      ].some((value) => value.toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "all" ||
        payment.payment_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [payments, orderMap, search, statusFilter]);

  const pendingCount = payments.filter(
    (payment) => payment.payment_status === "pending_verification"
  ).length;

  const paidPayments = payments.filter(
    (payment) => payment.payment_status === "paid"
  );

  const paidTotal = paidPayments.reduce(
    (sum, payment) => sum + Number(payment.amount),
    0
  );

  const failedCount = payments.filter(
    (payment) => payment.payment_status === "failed"
  ).length;

  function handleOrderSelection(orderId: string) {
    setSelectedOrderId(orderId);

    const order = orders.find((item) => item.id === orderId);
    setAmount(order ? String(order.total_amount) : "");
  }

  async function handleRecordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    let uploadedPath: string | null = null;

    try {
      if (!selectedOrderId) {
        throw new Error("Select an order first.");
      }

      if (!transactionReference.trim()) {
        throw new Error("Enter the bank transaction reference.");
      }

      if (!proofFile) {
        throw new Error("Select the bank transfer proof file.");
      }

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
      ];

      if (!allowedTypes.includes(proofFile.type)) {
        throw new Error("Use a JPG, PNG, WebP or PDF file.");
      }

      if (proofFile.size > 5 * 1024 * 1024) {
        throw new Error("The proof file must be 5 MB or less.");
      }

      const parsedAmount = Number(amount);

      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        throw new Error("Enter a valid payment amount.");
      }

      const selectedOrder = orders.find(
        (order) => order.id === selectedOrderId
      );

      if (!selectedOrder) {
        throw new Error("Selected order could not be found.");
      }

      if (parsedAmount !== Number(selectedOrder.total_amount)) {
        throw new Error("The amount must exactly match the order total.");
      }

      const supabase = createClient();

      const safeName = proofFile.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      uploadedPath = `${selectedOrderId}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("payment-proofs")
        .upload(uploadedPath, proofFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: proofFile.type,
        });

      if (uploadError) throw uploadError;

      const { error: recordError } = await supabase.rpc(
        "record_bank_transfer",
        {
          p_order_id: selectedOrderId,
          p_amount: parsedAmount,
          p_transaction_reference: transactionReference.trim(),
          p_proof_path: uploadedPath,
        }
      );

      if (recordError) {
        throw new Error(
          `The file was uploaded, but the payment record failed: ${recordError.message}. The uploaded file may need cleanup.`
        );
      }

      setSelectedOrderId("");
      setAmount("");
      setTransactionReference("");
      setProofFile(null);

      const fileInput = document.getElementById(
        "payment-proof-file"
      ) as HTMLInputElement | null;

      if (fileInput) fileInput.value = "";

      setSuccessMessage(
        "Bank transfer recorded. It is now waiting for verification."
      );

      await loadData();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not record payment."
      );
    } finally {
      setSaving(false);
    }
  }

  async function verifyPayment(payment: Payment) {
    const order = orderMap[payment.order_id];

    const confirmed = window.confirm(
      `Have you checked the bank account and confirmed receipt of ${money(
        payment.amount
      )} for ${order?.order_number ?? "this order"}?`
    );

    if (!confirmed) return;

    setWorkingPaymentId(payment.id);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase.rpc("verify_bank_transfer", {
        p_payment_id: payment.id,
      });

      if (error) throw error;

      setSuccessMessage(
        "Bank transfer verified. The order payment status is now PAID."
      );

      await loadData();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Payment verification failed."
      );
    } finally {
      setWorkingPaymentId(null);
    }
  }

  async function viewProof(payment: Payment) {
    const path = payment.bank_transfer_proof_url;

    if (!path) {
      setErrorMessage("No proof file is attached to this payment.");
      return;
    }

    setOpeningProofId(payment.id);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase.storage
        .from("payment-proofs")
        .createSignedUrl(path, 3600);

      if (error) throw error;

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not open payment proof."
      );
    } finally {
      setOpeningProofId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8">
          <a href="/admin" className="text-sm text-[#D5A84B] hover:underline">
            ← Back to Dashboard
          </a>

          <h1 className="mt-3 text-3xl font-bold">Payment Management</h1>

          <p className="mt-2 text-sm text-gray-400">
            Record bank transfers and verify customer payments.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="mb-5 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">
            {successMessage}
          </div>
        )}

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Total Payment Records</p>
            <p className="mt-2 text-3xl font-bold text-[#D5A84B]">
              {payments.length}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Awaiting Verification</p>
            <p className="mt-2 text-3xl font-bold text-amber-300">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Verified Payment Total</p>
            <p className="mt-2 text-2xl font-bold text-green-300">
              {money(paidTotal)}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Failed Payments</p>
            <p className="mt-2 text-3xl font-bold text-red-300">
              {failedCount}
            </p>
          </div>
        </section>

        <section className="mb-9 rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">
          <h2 className="text-xl font-semibold">Record Bank Transfer</h2>

          <p className="mb-6 mt-2 text-xs text-gray-400">
            Select a confirmed bank-transfer order, upload its proof and enter
            the transaction reference. The payment will remain unverified until
            staff checks the bank account.
          </p>

          <form onSubmit={handleRecordPayment} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Select Order *
              </label>

              <select
                required
                value={selectedOrderId}
                onChange={(event) => handleOrderSelection(event.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#D5A84B]"
              >
                <option value="">Choose a bank-transfer order</option>

                {eligibleOrders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {order.order_number} — {order.customer_name} —{" "}
                    {money(order.total_amount)}
                  </option>
                ))}
              </select>

              {eligibleOrders.length === 0 && (
                <p className="mt-2 text-xs text-amber-300">
                  No confirmed, unpaid bank-transfer orders are currently
                  available for recording.
                </p>
              )}
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Transfer Amount (LKR) *
                </label>

                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="Order total"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Bank Transaction Reference *
                </label>

                <input
                  required
                  value={transactionReference}
                  onChange={(event) => setTransactionReference(event.target.value)}
                  placeholder="Enter reference number"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Bank Transfer Proof *
              </label>

              <input
                id="payment-proof-file"
                required
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(event) =>
                  setProofFile(event.target.files?.[0] ?? null)
                }
                className="block w-full text-sm text-gray-300 file:mr-4 file:rounded-lg file:border-0 file:bg-[#D5A84B] file:px-4 file:py-2 file:font-semibold file:text-[#071426]"
              />

              <p className="mt-2 text-xs text-gray-500">
                JPG, PNG, WebP or PDF. Maximum file size: 5 MB.
              </p>
            </div>

            <button
              type="submit"
              disabled={saving || loading || eligibleOrders.length === 0}
              className="rounded-lg bg-[#D5A84B] px-7 py-3 font-semibold text-[#071426] hover:bg-[#E6BD68] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Uploading and Recording..." : "Record Bank Transfer"}
            </button>

          </form>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">

          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Payment Records</h2>
              <p className="mt-1 text-xs text-gray-400">
                Review transfer information and verify payments.
              </p>
            </div>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order or transaction reference..."
              className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-sm outline-none focus:border-[#D5A84B] lg:max-w-sm"
            />
          </div>

          <div className="mb-6 flex flex-wrap gap-2">
            {[
              ["all", "All Payments"],
              ["pending_verification", "Awaiting Verification"],
              ["paid", "Paid"],
              ["failed", "Failed"],
              ["refunded", "Refunded"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatusFilter(value)}
                className={`rounded-lg px-3 py-2 text-xs font-medium ${
                  statusFilter === value
                    ? "bg-[#D5A84B] text-[#071426]"
                    : "border border-white/10 text-gray-300 hover:border-[#D5A84B]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="py-12 text-center text-gray-400">
              Loading payments...
            </p>
          ) : filteredPayments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 py-12 text-center">
              <p className="font-medium">No payment records found.</p>
              <p className="mt-2 text-sm text-gray-400">
                Record a bank transfer above or change your search.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPayments.map((payment) => {
                const order = orderMap[payment.order_id];
                const isWorking = workingPaymentId === payment.id;

                return (
                  <article
                    key={payment.id}
                    className="rounded-xl border border-white/10 bg-[#071426] p-4 sm:p-5"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

                      <div className="min-w-0">
                        <p className="font-semibold text-[#D5A84B]">
                          {order?.order_number ?? "Unknown order"}
                        </p>

                        <p className="mt-2 text-sm font-medium">
                          {order?.customer_name ?? "Customer unavailable"}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          {order?.customer_phone ?? ""}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-400">
                          <span>{readable(payment.payment_method)}</span>
                          <span>•</span>
                          <span>{formatDate(payment.created_at)}</span>
                        </div>

                        <p className="mt-3 text-xs text-gray-400">
                          Transaction Reference:{" "}
                          <span className="text-gray-200">
                            {payment.transaction_reference || "Not provided"}
                          </span>
                        </p>

                        {payment.verified_at && (
                          <p className="mt-2 text-xs text-green-300">
                            Verified on {formatDate(payment.verified_at)}
                          </p>
                        )}
                      </div>

                      <div className="lg:text-right">
                        <p className="text-xs text-gray-400">Payment Amount</p>

                        <p className="mt-1 text-xl font-bold">
                          {money(payment.amount)}
                        </p>

                        <span
                          className={`mt-3 inline-block rounded-full px-3 py-1 text-[10px] font-semibold ${
                            payment.payment_status === "paid"
                              ? "bg-green-500/10 text-green-300"
                              : payment.payment_status === "pending_verification"
                                ? "bg-amber-500/10 text-amber-300"
                                : "bg-red-500/10 text-red-300"
                          }`}
                        >
                          {readable(payment.payment_status)}
                        </span>
                      </div>

                    </div>

                    <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">

                      {payment.bank_transfer_proof_url && (
                        <button
                          type="button"
                          disabled={openingProofId === payment.id}
                          onClick={() => viewProof(payment)}
                          className="rounded-lg border border-white/15 px-4 py-2 text-xs hover:border-[#D5A84B] hover:text-[#D5A84B] disabled:opacity-50"
                        >
                          {openingProofId === payment.id
                            ? "Opening..."
                            : "View Transfer Proof"}
                        </button>
                      )}

                      {payment.payment_method === "bank_transfer" &&
                        payment.payment_status === "pending_verification" && (
                          <button
                            type="button"
                            disabled={isWorking}
                            onClick={() => verifyPayment(payment)}
                            className="rounded-lg bg-[#D5A84B] px-4 py-2 text-xs font-semibold text-[#071426] hover:bg-[#E6BD68] disabled:opacity-50"
                          >
                            {isWorking
                              ? "Verifying..."
                              : "Verify Bank Transfer"}
                          </button>
                        )}

                      {payment.payment_method === "card" &&
                        payment.payment_status !== "paid" && (
                          <span className="self-center text-xs text-amber-300">
                            Awaiting secure payment gateway integration.
                          </span>
                        )}

                    </div>
                  </article>
                );
              })}
            </div>
          )}

        </section>

        <p className="mt-7 text-center text-xs text-gray-500">
          Pradeep Radio Electronics & Sasandi Enterprises
        </p>

      </div>
    </main>
  );
}
