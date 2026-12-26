
export type CartItem = {
  productId: string;
  name: string;
  slug: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string | null;
};

const CART_STORAGE_KEY = "pradeep_electronics_cart_v1";
const CART_EVENT = "pradeep-cart-updated";

export function getCart(): CartItem[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY);

    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item): item is CartItem => {
      return (
        typeof item.productId === "string" &&
        typeof item.name === "string" &&
        typeof item.slug === "string" &&
        typeof item.unitPrice === "number" &&
        Number.isFinite(item.unitPrice) &&
        item.unitPrice >= 0 &&
        Number.isInteger(item.quantity) &&
        item.quantity >= 1 &&
        item.quantity <= 99
      );
    });
  } catch {
    return [];
  }
}

export function saveCart(items: CartItem[]) {
  if (typeof window === "undefined") return;

  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));

  window.dispatchEvent(new Event(CART_EVENT));
}

export function addToCart(item: Omit<CartItem, "quantity">) {
  const currentCart = getCart();

  const existing = currentCart.find(
    (cartItem) => cartItem.productId === item.productId
  );

  if (existing) {
    if (existing.quantity >= 99) {
      throw new Error("Maximum quantity of 99 reached.");
    }

    existing.quantity += 1;
  } else {
    currentCart.push({
      ...item,
      quantity: 1,
    });
  }

  saveCart(currentCart);
  return currentCart;
}

export function updateCartQuantity(productId: string, quantity: number) {
  const currentCart = getCart();

  const updatedCart = currentCart.map((item) =>
    item.productId === productId
      ? { ...item, quantity: Math.max(1, Math.min(99, quantity)) }
      : item
  );

  saveCart(updatedCart);
  return updatedCart;
}

export function removeFromCart(productId: string) {
  const updatedCart = getCart().filter(
    (item) => item.productId !== productId
  );

  saveCart(updatedCart);
  return updatedCart;
}

export function clearCart() {
  saveCart([]);
}

export function getCartEventName() {
  return CART_EVENT;
}
