"use client";

import React from "react";

export type ReceiptItem = {
  name: string;
  sku?: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type ReceiptData = {
  mode: "pos" | "online_bank_transfer";
  orderNumber: string;
  date: string; // ISO string or formatted date
  customerName: string;
  customerPhone?: string | null;
  deliveryMethod?: "delivery" | "pickup";
  deliveryAddress?: string | null;
  items: ReceiptItem[];
  subtotal: number;
  deliveryFee?: number;
  totalAmount: number;
  // POS only
  cashReceived?: number;
  balance?: number;
  // Online only
  paymentMethodLabel?: string | null;
  paymentStatus?: string;
};

function formatLKR(value: number) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDateTime(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

function cleanPhone(phone?: string | null) {
  const trimmed = (phone ?? "").trim();
  if (!trimmed || trimmed === "0000000000") return null;
  return trimmed;
}

type ReceiptDocumentProps = {
  receipt: ReceiptData;
  paperWidth?: "80mm" | "A4";
  id?: string;
};

export default function ReceiptDocument({
  receipt,
  paperWidth = "80mm",
  id = "printable-receipt",
}: ReceiptDocumentProps) {
  const isPOS = receipt.mode === "pos";
  const displayPhone = cleanPhone(receipt.customerPhone);
  const widthClass =
    paperWidth === "80mm"
      ? "mx-auto w-[302px] p-4 text-[12px]"
      : "mx-auto w-full max-w-[794px] p-8 text-[14px]";

  return (
    <div
      id={id}
      style={{ backgroundColor: "#ffffff", color: "#000000" }}
      className={`font-mono shadow-sm ${widthClass} print:m-0 print:w-full print:max-w-none print:shadow-none`}
    >
      {/* Header / Shop Branding */}
      <div
        style={{ borderColor: "#9ca3af" }}
        className="border-b border-dashed pb-3 text-center"
      >
        <h2 className="text-base font-bold uppercase tracking-wide">
          Pradeep Radio Electronics
        </h2>
        <p
          style={{ color: "#374151" }}
          className="text-[11px] font-semibold uppercase"
        >
          &amp; Sasandi Enterprises
        </p>
        <p style={{ color: "#4b5563" }} className="mt-1 text-[11px]">
          209, Goodshed Road, Ratnapura, Sri Lanka
        </p>
        <p
          style={{ borderColor: "#000000" }}
          className="mt-2 inline-block rounded border px-2 py-0.5 text-[10px] font-bold uppercase"
        >
          {isPOS ? "Cash Receipt" : "Tax / Payment Invoice"}
        </p>
      </div>

      {/* Order Meta */}
      <div
        style={{ borderColor: "#9ca3af" }}
        className="space-y-1 border-b border-dashed py-2.5 text-[11px]"
      >
        <div className="flex justify-between gap-2">
          <span style={{ color: "#4b5563" }}>Bill / Order No:</span>
          <span className="font-bold">{receipt.orderNumber}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span style={{ color: "#4b5563" }}>Date:</span>
          <span>{formatDateTime(receipt.date)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span style={{ color: "#4b5563" }}>Customer:</span>
          <span className="text-right font-medium">{receipt.customerName}</span>
        </div>
        {displayPhone && (
          <div className="flex justify-between gap-2">
            <span style={{ color: "#4b5563" }}>Phone:</span>
            <span>{displayPhone}</span>
          </div>
        )}
        {!isPOS && receipt.deliveryMethod && (
          <div className="flex justify-between gap-2">
            <span style={{ color: "#4b5563" }}>Method:</span>
            <span className="capitalize">{receipt.deliveryMethod}</span>
          </div>
        )}
        {!isPOS && receipt.deliveryAddress && (
          <div className="pt-1">
            <span style={{ color: "#4b5563" }}>Address: </span>
            <span>{receipt.deliveryAddress}</span>
          </div>
        )}
      </div>

      {/* Items Table */}
      <div
        style={{ borderColor: "#9ca3af" }}
        className="border-b border-dashed py-2.5"
      >
        <div
          style={{ borderColor: "#d1d5db", color: "#374151" }}
          className="mb-1.5 flex justify-between border-b pb-1 text-[10px] font-bold uppercase"
        >
          <span className="flex-1">Item</span>
          <span className="w-10 text-center">Qty</span>
          <span className="w-20 text-right">Amount</span>
        </div>

        <div className="space-y-2">
          {receipt.items.map((item, idx) => (
            <div key={`${item.name}-${idx}`} className="text-[11px]">
              <div className="flex items-start justify-between gap-2">
                <span className="flex-1 font-medium leading-tight">
                  {item.name}
                </span>
                <span className="w-10 text-center">{item.quantity}</span>
                <span className="w-20 text-right font-semibold">
                  {formatLKR(item.lineTotal)}
                </span>
              </div>
              <div style={{ color: "#6b7280" }} className="text-[10px]">
                {item.sku ? `SKU: ${item.sku} · ` : ""}
                {formatLKR(item.unitPrice)} each
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Totals */}
      <div
        style={{ borderColor: "#9ca3af" }}
        className="space-y-1.5 border-b border-dashed py-2.5 text-[11px]"
      >
        <div className="flex justify-between">
          <span style={{ color: "#4b5563" }}>Subtotal</span>
          <span>{formatLKR(receipt.subtotal)}</span>
        </div>

        {!isPOS && Number(receipt.deliveryFee ?? 0) > 0 && (
          <div className="flex justify-between">
            <span style={{ color: "#4b5563" }}>Delivery Fee</span>
            <span>{formatLKR(Number(receipt.deliveryFee))}</span>
          </div>
        )}

        <div
          style={{ borderColor: "#000000" }}
          className="flex justify-between border-t pt-1.5 text-sm font-bold"
        >
          <span>TOTAL</span>
          <span>{formatLKR(receipt.totalAmount)}</span>
        </div>

        {/* Mode-specific Payment Section */}
        {isPOS ? (
          <div
            style={{ borderColor: "#d1d5db" }}
            className="mt-2 space-y-1 border-t border-dashed pt-2"
          >
            <div className="flex justify-between">
              <span style={{ color: "#374151" }}>Cash Received</span>
              <span className="font-semibold">
                {formatLKR(Number(receipt.cashReceived ?? 0))}
              </span>
            </div>
            <div className="flex justify-between text-xs font-bold">
              <span>Balance</span>
              <span>{formatLKR(Number(receipt.balance ?? 0))}</span>
            </div>
          </div>
        ) : (
          <div
            style={{ borderColor: "#d1d5db" }}
            className="mt-2 space-y-1 border-t border-dashed pt-2"
          >
            <div className="flex justify-between">
              <span style={{ color: "#374151" }}>Payment Method</span>
              <span className="font-semibold">
                {receipt.paymentMethodLabel || "Bank Transfer"}
              </span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: "#374151" }}>Payment Status</span>
              <span className="font-semibold uppercase">
                {receipt.paymentStatus?.replaceAll("_", " ") || "Paid"}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ color: "#4b5563" }} className="pt-3 text-center text-[10px]">
        <p style={{ color: "#000000" }} className="font-semibold">
          Thank you for shopping with us!
        </p>
      </div>
    </div>
  );
}