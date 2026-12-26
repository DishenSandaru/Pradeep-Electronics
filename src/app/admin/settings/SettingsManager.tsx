
"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type StoreSettings = {
  id: boolean;
  bank_transfer_enabled: boolean;
  card_payment_enabled: boolean;
  cod_enabled: boolean;
  delivery_enabled: boolean;
  pickup_enabled: boolean;
  delivery_fee: number | string;
  updated_at: string;
};

type SettingKey =
  | "bank_transfer_enabled"
  | "card_payment_enabled"
  | "cod_enabled"
  | "delivery_enabled"
  | "pickup_enabled";

type SettingsDraft = Record<SettingKey, boolean> & {
  delivery_fee: string;
};

const settingGroups = [
  {
    title: "Payment Methods",
    description: "Choose which payment methods your shop accepts.",
    options: [
      {
        key: "bank_transfer_enabled",
        label: "Bank Transfer",
        description: "Allow customers to pay by bank transfer.",
      },
      {
        key: "card_payment_enabled",
        label: "Online Card Payment",
        description: "Requires a connected payment gateway before accepting real payments.",
      },
      {
        key: "cod_enabled",
        label: "Cash on Delivery (COD)",
        description: "Allow customers to pay when their order is delivered.",
      },
    ],
  },
  {
    title: "Order Fulfilment",
    description: "Choose how customers can receive their orders.",
    options: [
      {
        key: "delivery_enabled",
        label: "Islandwide Delivery",
        description: "Allow customers to request delivery to their address.",
      },
      {
        key: "pickup_enabled",
        label: "Shop Pickup",
        description: "Allow customers to collect orders from the Ratnapura shop.",
      },
    ],
  },
] as const;

export default function SettingsManager() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [draft, setDraft] = useState<SettingsDraft | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("store_settings")
        .select("*")
        .eq("id", true)
        .single();

      if (error) throw error;

      const loaded = data as StoreSettings;

      setSettings(loaded);

      setDraft({
        bank_transfer_enabled: loaded.bank_transfer_enabled,
        card_payment_enabled: loaded.card_payment_enabled,
        cod_enabled: loaded.cod_enabled,
        delivery_enabled: loaded.delivery_enabled,
        pickup_enabled: loaded.pickup_enabled,
        delivery_fee: String(loaded.delivery_fee ?? 0),
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not load store settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  function toggleSetting(key: SettingKey) {
    if (!draft) return;

    setDraft((current) => {
      if (!current) return current;

      return {
        ...current,
        [key]: !current[key],
      };
    });

    setSuccessMessage("");
    setErrorMessage("");
  }

  function updateDeliveryFee(value: string) {
    if (!draft) return;

    setDraft((current) => {
      if (!current) return current;

      return {
        ...current,
        delivery_fee: value,
      };
    });

    setSuccessMessage("");
    setErrorMessage("");
  }

  const deliveryFeeNumber = Number(draft?.delivery_fee);

  const deliveryFeeValid =
    draft !== null &&
    draft.delivery_fee.trim() !== "" &&
    Number.isFinite(deliveryFeeNumber) &&
    deliveryFeeNumber >= 0 &&
    deliveryFeeNumber <= 1000000;

  const hasChanges =
    settings !== null &&
    draft !== null &&
    (
      settings.bank_transfer_enabled !== draft.bank_transfer_enabled ||
      settings.card_payment_enabled !== draft.card_payment_enabled ||
      settings.cod_enabled !== draft.cod_enabled ||
      settings.delivery_enabled !== draft.delivery_enabled ||
      settings.pickup_enabled !== draft.pickup_enabled ||
      Number(settings.delivery_fee) !== Number(draft.delivery_fee)
    );

  async function saveSettings() {
    if (!draft) return;

    if (!deliveryFeeValid) {
      setErrorMessage("Enter a valid delivery fee between LKR 0 and LKR 1,000,000.");
      return;
    }

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase
        .from("store_settings")
        .update({
          bank_transfer_enabled: draft.bank_transfer_enabled,
          card_payment_enabled: draft.card_payment_enabled,
          cod_enabled: draft.cod_enabled,
          delivery_enabled: draft.delivery_enabled,
          pickup_enabled: draft.pickup_enabled,
          delivery_fee: deliveryFeeNumber,
          updated_at: new Date().toISOString(),
        })
        .eq("id", true);

      if (error) throw error;

      setSuccessMessage("Store settings saved successfully.");

      await loadSettings();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not save store settings."
      );
    } finally {
      setSaving(false);
    }
  }

  function resetChanges() {
    if (!settings) return;

    setDraft({
      bank_transfer_enabled: settings.bank_transfer_enabled,
      card_payment_enabled: settings.card_payment_enabled,
      cod_enabled: settings.cod_enabled,
      delivery_enabled: settings.delivery_enabled,
      pickup_enabled: settings.pickup_enabled,
      delivery_fee: String(settings.delivery_fee ?? 0),
    });

    setSuccessMessage("");
    setErrorMessage("");
  }

  function formatDate(value: string) {
    return new Intl.DateTimeFormat("en-LK", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">

        <div className="mb-8">
          <a href="/admin" className="text-sm text-[#D5A84B] hover:underline">
            ← Back to Dashboard
          </a>

          <h1 className="mt-3 text-3xl font-bold">
            Store Settings
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Manage payment methods, delivery charges and order fulfilment.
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

        {loading || !draft ? (
          <div className="rounded-xl border border-white/10 bg-[#10233B] py-16 text-center text-gray-400">
            Loading store settings...
          </div>
        ) : (
          <div className="space-y-7">

            {settingGroups.map((group) => (
              <section
                key={group.title}
                className="rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7"
              >
                <div className="mb-6">
                  <h2 className="text-xl font-semibold">
                    {group.title}
                  </h2>

                  <p className="mt-2 text-sm text-gray-400">
                    {group.description}
                  </p>
                </div>

                <div className="space-y-4">
                  {group.options.map((option) => {
                    const key = option.key as SettingKey;
                    const enabled = draft[key];

                    return (
                      <div
                        key={option.key}
                        className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#071426] p-4 sm:p-5"
                      >
                        <div className="min-w-0">
                          <h3 className="font-medium">
                            {option.label}
                          </h3>

                          <p className="mt-1 text-xs leading-5 text-gray-400">
                            {option.description}
                          </p>

                          <p
                            className={`mt-2 text-xs font-semibold ${
                              enabled ? "text-green-300" : "text-gray-500"
                            }`}
                          >
                            {enabled ? "ENABLED" : "DISABLED"}
                          </p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={`Toggle ${option.label}`}
                          onClick={() => toggleSetting(key)}
                          className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                            enabled ? "bg-[#D5A84B]" : "bg-gray-600"
                          }`}
                        >
                          <span
                            className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                              enabled ? "left-6" : "left-1"
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {group.title === "Order Fulfilment" && (
                  <div className="mt-5 rounded-xl border border-white/10 bg-[#071426] p-4 sm:p-5">
                    <label className="mb-2 block text-sm font-semibold">
                      Islandwide Delivery Fee (LKR)
                    </label>

                    <p className="mb-4 text-xs leading-5 text-gray-400">
                      This amount will be added to the customer's order total
                      when Islandwide Delivery is selected. Shop Pickup remains
                      free.
                    </p>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <div className="relative w-full sm:max-w-xs">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-400">
                          Rs.
                        </span>

                        <input
                          type="number"
                          min="0"
                          max="1000000"
                          step="0.01"
                          value={draft.delivery_fee}
                          onChange={(event) =>
                            updateDeliveryFee(event.target.value)
                          }
                          className="w-full rounded-lg border border-white/10 bg-[#10233B] py-3 pl-12 pr-4 text-white outline-none focus:border-[#D5A84B]"
                          placeholder="0.00"
                        />
                      </div>

                      <span className="text-xs text-gray-400">
                        {draft.delivery_enabled
                          ? "Delivery is currently enabled."
                          : "Delivery is currently disabled."}
                      </span>
                    </div>
                  </div>
                )}
              </section>
            ))}

            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
              <p className="text-sm font-medium text-amber-200">
                Payment gateway reminder
              </p>

              <p className="mt-2 text-xs leading-5 text-gray-400">
                Enabling Online Card Payment here only changes the store
                setting. A real payment gateway and verified server-side
                callbacks must be connected before accepting card payments.
              </p>
            </div>

            <div className="flex flex-col gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-gray-400">Last saved:</p>

                <p className="mt-1 text-sm text-gray-300">
                  {settings ? formatDate(settings.updated_at) : "Not available"}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={resetChanges}
                  disabled={!hasChanges || saving}
                  className="rounded-lg border border-white/15 px-5 py-3 text-sm hover:border-white/40 disabled:opacity-40"
                >
                  Discard Changes
                </button>

                <button
                  type="button"
                  onClick={saveSettings}
                  disabled={!hasChanges || saving || !deliveryFeeValid}
                  className="rounded-lg bg-[#D5A84B] px-7 py-3 text-sm font-semibold text-[#071426] hover:bg-[#E6BD68] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </div>

          </div>
        )}

        <p className="mt-7 text-center text-xs text-gray-500">
          Pradeep Radio Electronics & Sasandi Enterprises
        </p>

      </div>
    </main>
  );
}
