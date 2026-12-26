import type { ReactNode } from "react";
import StoreFooter from "./StoreFooter";
import StoreHeader from "./StoreHeader";

/** Shared frame for every customer-facing page. */
export default function StoreShell({ children }: { children: ReactNode }) {
  return (
    <div className="storefront flex min-h-screen flex-col">
      <StoreHeader />
      <main className="flex-1">{children}</main>
      <StoreFooter />
    </div>
  );
}
