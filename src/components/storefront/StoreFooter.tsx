import Link from "next/link";
import {
  STORE_EMAIL,
  STORE_MAP_URL,
  STORE_NAME,
  whatsappLink,
} from "@/lib/storefront";
import Icon from "./Icon";
import { BrandMark } from "./StoreHeader";

const columns = [
  {
    title: "Shop",
    links: [
      { href: "/", label: "Home" },
      { href: "/shop", label: "All products" },
      { href: "/#categories", label: "Categories" },
      { href: "/#about", label: "About us" },
    ],
  },
  {
    title: "Your order",
    links: [
      { href: "/cart", label: "Shopping cart" },
      { href: "/track-order", label: "Track your order" },
      { href: "/account", label: "My account" },
      { href: "/#ordering", label: "How ordering works" },
    ],
  },
];

export default function StoreFooter() {
  return (
    <footer className="sf-rule bg-deep">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr] lg:px-8">
        <div className="col-span-2 lg:col-span-1">
          <BrandMark />
          <p className="mt-5 max-w-xs text-sm leading-6 text-mist">
            Your trusted electronics partner in Ratnapura.
          </p>
        </div>

        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-sm font-semibold">{column.title}</h2>
            <ul className="mt-3 text-sm text-mist">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    prefetch={false}
                    className="inline-block py-1.5 transition hover:text-gold-light"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className="col-span-2 text-sm sm:col-span-1">
          <h2 className="font-semibold">Visit or contact us</h2>
          <address className="mt-4 not-italic leading-6 text-mist">
            209, Goodshed Road,
            <br />
            Ratnapura, Sri Lanka
          </address>
          <ul className="mt-3 text-mist">
            <li>
              <a
                href={STORE_MAP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 py-1.5 transition hover:text-gold-light"
              >
                <Icon name="pin" className="h-4 w-4" /> Get directions
              </a>
            </li>
            {whatsappLink && (
              <li>
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 py-1.5 transition hover:text-gold-light"
                >
                  <Icon name="chat" className="h-4 w-4" /> WhatsApp us
                </a>
              </li>
            )}
            <li>
              <a
                href={`mailto:${STORE_EMAIL}`}
                className="inline-flex items-center gap-2 break-all py-1.5 transition hover:text-gold-light"
              >
                <Icon name="mail" className="h-4 w-4" /> {STORE_EMAIL}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="sf-rule">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-dim sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} {STORE_NAME}. All rights reserved.
          </p>
          <Link
            href="/admin/login"
            prefetch={false}
            className="w-fit py-1 transition hover:text-snow"
          >
            Staff sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}
