export const STORE_NAME = "Pradeep Radio Electronics & Sasandi Enterprises";
export const STORE_EMAIL = "pradeepradioelectronics@gmail.com";
export const STORE_MAP_URL = "https://share.google/uSm5H6uIBazrn27Nv";

/**
 * Shop WhatsApp number in international format, digits only (e.g. 947XXXXXXXX).
 * WhatsApp buttons stay hidden across the storefront until this is filled in.
 */
export const STORE_WHATSAPP = "";

export const whatsappLink = STORE_WHATSAPP
  ? `https://wa.me/${STORE_WHATSAPP}`
  : null;

export function formatPrice(value: number | string | null) {
  if (value === null) return "Contact for Price";

  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(Number(value));
}

export function productInquiryLink(product: {
  name: string;
  sku: string | null;
}) {
  const subject = encodeURIComponent(`Product Inquiry - ${product.name}`);

  const body = encodeURIComponent(
    `Hello Pradeep Radio Electronics,\n\nI would like to inquire about this product:\n\nProduct: ${product.name}\nSKU: ${product.sku ?? "Not available"}\n\nPlease provide more details.\n\nThank you.`
  );

  return `mailto:${STORE_EMAIL}?subject=${subject}&body=${body}`;
}

export function cartInquiryLink(items: { name: string; quantity: number }[]) {
  const subject = encodeURIComponent("Product Inquiry - Cart items");
  const lines = items.map((item) => `- ${item.name} x ${item.quantity}`);

  const body = encodeURIComponent(
    `Hello Pradeep Radio Electronics,\n\nI would like to inquire about these products:\n\n${lines.join("\n")}\n\nThank you.`
  );

  return `mailto:${STORE_EMAIL}?subject=${subject}&body=${body}`;
}
