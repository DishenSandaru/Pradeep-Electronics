"use client";

import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import CartDrawer from "./CartDrawer";
import Icon from "./Icon";

const navLinks = [
  { href: "/shop", label: "Shop" },
  { href: "/#categories", label: "Categories" },
  { href: "/track-order", label: "Track order" },
  { href: "/#about", label: "About us" },
  { href: "/#contact", label: "Contact" },
];

function SearchForm({ id, onSubmit }: { id: string; onSubmit?: () => void }) {
  return (
    <Form action="/shop" role="search" onSubmit={onSubmit} className="relative">
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <Icon
        name="search"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim"
      />
      <input
        id={id}
        name="q"
        type="search"
        placeholder="Search products"
        className="sf-input !min-h-11 !py-2 !pl-9"
      />
    </Form>
  );
}

export function BrandMark() {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span className="sf-display flex h-10 w-10 shrink-0 items-center justify-center border border-gold text-sm text-gold-light">
        PR
      </span>
      <span className="min-w-0 leading-tight">
        <span className="sf-display block truncate text-base sm:text-xl">
          Pradeep Radio Electronics
        </span>
        <span className="block truncate text-xs text-mist">
          &amp; Sasandi Enterprises
        </span>
      </span>
    </span>
  );
}

export default function StoreHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-gold/20 bg-[rgba(10,10,11,0.92)] backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:gap-6 lg:px-8">
        <Link
          href="/"
          onClick={closeMenu}
          aria-label="Pradeep Radio Electronics & Sasandi Enterprises home"
          className="mr-auto min-w-0"
        >
          <BrandMark />
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-6 text-sm font-medium text-mist lg:flex"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap py-2 transition hover:text-snow"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden w-48 xl:block">
          <SearchForm id="header-search" />
        </div>

        <div className="flex shrink-0 items-center">
          <Link
            href="/account"
            prefetch={false}
            aria-label="My account"
            className="hidden h-11 w-11 items-center justify-center transition hover:bg-raised hover:text-gold-light sm:flex"
          >
            <Icon name="user" className="h-6 w-6" />
          </Link>

          <CartDrawer />

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="store-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu and search"}
            className="flex h-11 w-11 cursor-pointer items-center justify-center transition hover:bg-raised xl:hidden"
          >
            <Icon name={menuOpen ? "close" : "menu"} className="h-6 w-6" />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="store-menu"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-deep px-4 pb-6 pt-4 sm:px-6 xl:hidden"
        >
          <SearchForm id="menu-search" onSubmit={closeMenu} />
          <nav aria-label="Menu" className="mt-3 lg:hidden">
            {[...navLinks, { href: "/account", label: "My account" }].map(
              (link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  className="block border-b border-line py-3.5 font-medium"
                >
                  {link.label}
                </Link>
              )
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
