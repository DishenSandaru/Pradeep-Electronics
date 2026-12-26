"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getCart, getCartEventName, type CartItem } from "@/lib/cart";

function subscribe(onChange: () => void) {
  const eventName = getCartEventName();

  window.addEventListener(eventName, onChange);
  // Fires when the cart changes in another tab.
  window.addEventListener("storage", onChange);

  return () => {
    window.removeEventListener(eventName, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// A string snapshot stays equal between renders until the cart really changes.
const getSnapshot = () => JSON.stringify(getCart());
const getServerSnapshot = () => null;

/** Live view of the stored cart. `loaded` is false during server rendering. */
export function useCart() {
  const snapshot = useSyncExternalStore<string | null>(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  return useMemo(() => {
    const items: CartItem[] = snapshot ? JSON.parse(snapshot) : [];

    return {
      items,
      loaded: snapshot !== null,
      totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: items.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0
      ),
    };
  }, [snapshot]);
}
