import type { ReactNode } from "react";

/**
 * Editorial eyebrow above a section heading: "01 — Recently added".
 * The number is a CSS counter (see .sf-index), so it stays in sequence even
 * when a section such as LatestProducts is not rendered.
 */
export default function SectionIndex({ children }: { children: ReactNode }) {
  return (
    <p className="sf-index text-xs font-semibold uppercase tracking-[0.24em] text-gold-light">
      {children}
    </p>
  );
}
