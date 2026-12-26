"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

const categories = [
  {
    name: "Electronic Components",
    icon: "⚡",
    description: "Resistors, ICs, capacitors, transistors and more.",
  },
  {
    name: "Speakers & Amplifiers",
    icon: "🔊",
    description: "Audio equipment, speakers and accessories.",
  },
  {
    name: "Fans & Spare Parts",
    icon: "🌀",
    description: "Stand fans, ceiling fans, motors and replacement parts.",
  },
  {
    name: "Home Appliances",
    icon: "🏠",
    description: "Irons, toasters, ovens and everyday appliances.",
  },
  {
    name: "Cables & Connectors",
    icon: "🔌",
    description: "Cables, jacks, adapters and useful connectors.",
  },
  {
    name: "Computer Accessories",
    icon: "⌨️",
    description: "Keyboards, mice and other computer accessories.",
  },
];

const storeHighlights = [
  {
    icon: "🚚",
    title: "Islandwide Delivery",
    description: "Delivery options for customers across Sri Lanka.",
  },
  {
    icon: "🏪",
    title: "Shop Pickup",
    description: "Order online and collect from our Ratnapura store.",
  },
  {
    icon: "💳",
    title: "Bank Transfer",
    description: "A convenient payment option for online orders.",
  },
];

export default function Home() {
  const [search, setSearch] = useState("");

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return categories;

    return categories.filter(
      (category) =>
        category.name.toLowerCase().includes(query) ||
        category.description.toLowerCase().includes(query)
    );
  }, [search]);

  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-900">
      {/* Announcement bar */}
      <div className="bg-[#102747] px-4 py-2 text-center text-xs font-medium tracking-wide text-white sm:text-sm">
        Your Trusted Electronics Partner in Ratnapura
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="Pradeep Radio Electronics home">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#102747] text-lg font-black text-[#e8bd66] shadow-sm">
              PR
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-tight text-[#102747] sm:text-base">
                PRADEEP RADIO
              </p>
              <p className="truncate text-[9px] font-bold tracking-[0.13em] text-slate-500 sm:text-[10px] sm:tracking-[0.17em]">
                ELECTRONICS & SASANDI ENTERPRISES
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 lg:flex" aria-label="Main navigation">
            <a href="#home" className="transition hover:text-[#bd872e]">Home</a>
            <a href="#categories" className="transition hover:text-[#bd872e]">Categories</a>
            <a href="#about" className="transition hover:text-[#bd872e]">About Us</a>
            <a href="#contact" className="transition hover:text-[#bd872e]">Contact</a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/cart"
              className="hidden rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-bold text-[#102747] transition hover:border-[#c28d32] hover:text-[#a87524] sm:inline-flex"
            >
              Cart
            </Link>
            <Link
              href="/shop"
              className="rounded-lg bg-[#c28d32] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#a87524] sm:px-5 sm:text-sm"
            >
              Explore Shop
            </Link>
          </div>
        </div>

        {/* Compact navigation for smaller screens */}
        <div className="border-t border-slate-100 lg:hidden">
          <nav className="mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-4 py-2.5 text-xs font-semibold text-slate-600 sm:px-6" aria-label="Mobile navigation">
            <a href="#home" className="whitespace-nowrap hover:text-[#bd872e]">Home</a>
            <a href="#categories" className="whitespace-nowrap hover:text-[#bd872e]">Categories</a>
            <a href="#about" className="whitespace-nowrap hover:text-[#bd872e]">About Us</a>
            <a href="#contact" className="whitespace-nowrap hover:text-[#bd872e]">Contact</a>
            <Link href="/account" className="whitespace-nowrap hover:text-[#bd872e]">My Account</Link>
            <Link href="/track-order" className="whitespace-nowrap hover:text-[#bd872e]">Track Order</Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section id="home" className="relative isolate overflow-hidden bg-[#102747]">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-[26rem] w-[26rem] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-56 left-[38%] h-[34rem] w-[34rem] rounded-full bg-[#c28d32]/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.08fr_0.92fr] lg:px-8 lg:py-28">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#e8bd66]/30 bg-white/5 px-4 py-2 text-[10px] font-bold tracking-[0.16em] text-[#e8bd66] sm:text-xs">
              <span className="h-2 w-2 rounded-full bg-[#e8bd66]" />
              YOUR LOCAL ELECTRONICS STORE
            </div>

            <h1 className="max-w-3xl text-4xl font-black leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Everything Electronics.
              <span className="mt-2 block text-[#e8bd66]">All in One Place.</span>
            </h1>

            <p className="mt-6 max-w-xl text-sm leading-8 text-slate-300 sm:text-base sm:leading-8 lg:text-lg">
              Discover electronic components, audio equipment, home appliances
              and everyday accessories at Pradeep Radio Electronics & Sasandi
              Enterprises.
            </p>

            <div className="mt-9 flex flex-wrap gap-3 sm:gap-4">
              <Link
                href="/shop"
                className="inline-flex items-center justify-center rounded-lg bg-[#c28d32] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-[#d19c40] sm:px-7 sm:py-4"
              >
                Browse Products <span className="ml-2" aria-hidden="true">→</span>
              </Link>
              <a
                href="#contact"
                className="inline-flex items-center justify-center rounded-lg border border-white/30 px-6 py-3.5 text-sm font-bold text-white transition hover:border-white/60 hover:bg-white/10 sm:px-7 sm:py-4"
              >
                Contact Our Store
              </a>
            </div>

            <div className="mt-11 grid max-w-xl grid-cols-3 gap-4 border-t border-white/15 pt-7">
              <div>
                <span className="block text-lg font-extrabold text-white sm:text-2xl">Wide</span>
                <span className="mt-1 block text-[11px] leading-5 text-slate-300 sm:text-xs">Product Selection</span>
              </div>
              <div>
                <span className="block text-lg font-extrabold text-white sm:text-2xl">Islandwide</span>
                <span className="mt-1 block text-[11px] leading-5 text-slate-300 sm:text-xs">Delivery Options</span>
              </div>
              <div>
                <span className="block text-lg font-extrabold text-white sm:text-2xl">Local</span>
                <span className="mt-1 block text-[11px] leading-5 text-slate-300 sm:text-xs">Shop Pickup</span>
              </div>
            </div>
          </div>

          {/* Brand visual */}
          <div className="relative mx-auto flex aspect-square w-full max-w-[27rem] items-center justify-center">
            <div className="absolute inset-3 rounded-full border border-[#e8bd66]/20" />
            <div className="absolute inset-10 rounded-full border border-white/10" />
            <div className="absolute inset-[4.5rem] rounded-full bg-[#c28d32]/10 blur-2xl" />
            <div className="relative flex h-60 w-60 flex-col items-center justify-center rounded-[2.3rem] border border-[#e8bd66]/30 bg-white/[0.07] shadow-2xl shadow-black/30 backdrop-blur sm:h-72 sm:w-72 lg:h-80 lg:w-80">
              <span className="text-7xl sm:text-8xl" aria-hidden="true">⚡</span>
              <span className="mt-4 text-3xl font-black tracking-[0.2em] text-white">PR</span>
              <span className="mt-2 text-center text-[10px] font-bold tracking-[0.25em] text-[#e8bd66] sm:text-xs">
                ELECTRONICS
              </span>
              <span className="mt-5 h-px w-16 bg-[#e8bd66]/60" />
              <span className="mt-3 text-[9px] font-semibold tracking-[0.18em] text-slate-300">
                RATNAPURA · SRI LANKA
              </span>
            </div>
            <div className="absolute right-0 top-[16%] rounded-xl border border-white/10 bg-[#1c385d] px-3 py-2.5 text-xs font-bold text-white shadow-xl sm:px-4 sm:text-sm">
              🔊 Audio
            </div>
            <div className="absolute bottom-[15%] left-0 rounded-xl border border-white/10 bg-[#1c385d] px-3 py-2.5 text-xs font-bold text-white shadow-xl sm:px-4 sm:text-sm">
              🔌 Components
            </div>
          </div>
        </div>
      </section>

      {/* Store highlights */}
      <section className="border-b border-slate-100 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 sm:grid-cols-3 sm:px-6 lg:px-8">
          {storeHighlights.map((item) => (
            <div key={item.title} className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm ring-1 ring-slate-200/70">
                <span aria-hidden="true">{item.icon}</span>
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#102747] sm:text-base">{item.title}</h2>
                <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="mx-auto max-w-7xl scroll-mt-28 px-5 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-extrabold tracking-[0.22em] text-[#bd872e] sm:text-xs">
              EXPLORE OUR STORE
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-[#102747] sm:text-4xl">
              Shop by Category
            </h2>
            <p className="mt-3 text-sm text-slate-500 sm:text-base">
              Find the electronics and accessories you need.
            </p>
          </div>

          <div className="w-full sm:max-w-xs">
            <label htmlFor="category-search" className="sr-only">Search categories</label>
            <input
              id="category-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search categories..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#c28d32] focus:bg-white focus:ring-2 focus:ring-[#c28d32]/20"
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCategories.map((category) => (
            <Link
              key={category.name}
              href="/shop"
              className="group rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-[#c28d32]/50 hover:shadow-xl hover:shadow-slate-200/70 sm:p-7"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#102747]/5 text-3xl transition group-hover:bg-[#102747]">
                <span className="transition group-hover:scale-110" aria-hidden="true">{category.icon}</span>
              </div>
              <h3 className="mt-6 text-lg font-extrabold text-[#102747]">{category.name}</h3>
              <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">{category.description}</p>
              <span className="mt-5 inline-flex items-center text-sm font-extrabold text-[#bd872e]">
                Explore products <span className="ml-2 transition group-hover:translate-x-1" aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>

        {filteredCategories.length === 0 && (
          <p className="rounded-xl bg-slate-50 py-12 text-center text-sm text-slate-500">
            No matching categories found. Try another search.
          </p>
        )}

        <div className="mt-9 text-center">
          <Link href="/shop" className="inline-flex items-center rounded-lg border border-[#102747] px-6 py-3 text-sm font-bold text-[#102747] transition hover:bg-[#102747] hover:text-white">
            View All Products <span className="ml-2" aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      {/* About */}
      <section id="about" className="scroll-mt-28 bg-[#f5f7fa]">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-6 sm:py-20 md:grid-cols-2 md:items-center lg:px-8">
          <div>
            <p className="text-[10px] font-extrabold tracking-[0.22em] text-[#bd872e] sm:text-xs">
              ABOUT OUR BUSINESS
            </p>
            <h2 className="mt-3 text-3xl font-black leading-tight text-[#102747] sm:text-4xl">
              Your Trusted Electronics Partner.
            </h2>
            <p className="mt-5 text-sm leading-8 text-slate-600 sm:text-base">
              Pradeep Radio Electronics & Sasandi Enterprises is based in
              Ratnapura, Sri Lanka. We aim to make electronics and everyday
              electrical products easier to discover and purchase.
            </p>
            <p className="mt-4 text-sm leading-8 text-slate-600 sm:text-base">
              Whether you are looking for electronic components, audio
              equipment, fan accessories or household appliances, explore our
              product range and contact us for assistance.
            </p>
            <a
              href="https://share.google/uSm5H6uIBazrn27Nv"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex rounded-lg bg-[#102747] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#1b3b65]"
            >
              Find Our Location <span className="ml-2" aria-hidden="true">→</span>
            </a>
          </div>

          <div className="relative overflow-hidden rounded-3xl bg-[#102747] p-8 text-white shadow-xl shadow-[#102747]/10 sm:p-12">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/10" />
            <div className="relative">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#e8bd66]/30 bg-white/5 text-4xl" aria-hidden="true">
                🏬
              </div>
              <h3 className="mt-7 text-2xl font-extrabold">Visit Our Store</h3>
              <p className="mt-4 text-sm leading-7 text-slate-300 sm:text-base">
                209, Goodshed Road,<br />
                Ratnapura, Sri Lanka.
              </p>
              <div className="mt-8 border-t border-white/15 pt-6">
                <p className="text-[10px] font-extrabold tracking-[0.2em] text-[#e8bd66] sm:text-xs">
                  OUR PROMISE
                </p>
                <p className="mt-3 text-lg font-bold leading-7 sm:text-xl">
                  Quality products. Helpful service. Trusted support.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact call to action */}
      <section id="contact" className="mx-auto max-w-7xl scroll-mt-28 px-5 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm sm:px-14 sm:py-16">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#c28d32]/10 blur-3xl" />
          <div className="relative">
            <p className="text-[10px] font-extrabold tracking-[0.22em] text-[#bd872e] sm:text-xs">
              WE ARE HERE TO HELP
            </p>
            <h2 className="mt-4 text-3xl font-black text-[#102747] sm:text-4xl">
              Looking for something?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
              Contact our store for product information, availability and
              assistance with your electronics requirements.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                href="mailto:pradeepradioelectronics@gmail.com"
                className="inline-flex rounded-lg bg-[#c28d32] px-7 py-3.5 text-sm font-bold text-white transition hover:bg-[#a87524]"
              >
                Email Our Store <span className="ml-2" aria-hidden="true">→</span>
              </a>
              <Link
                href="/shop"
                className="inline-flex rounded-lg border border-slate-200 px-7 py-3.5 text-sm font-bold text-[#102747] transition hover:border-[#102747] hover:bg-slate-50"
              >
                Browse Products
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0b1c32] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <h2 className="text-lg font-black tracking-wide">PRADEEP RADIO</h2>
            <p className="mt-2 text-[10px] font-bold tracking-[0.15em] text-[#e8bd66]">
              ELECTRONICS & SASANDI ENTERPRISES
            </p>
            <p className="mt-5 max-w-xs text-sm leading-7 text-slate-400">
              Your Trusted Electronics Partner.
            </p>
          </div>

          <div>
            <h3 className="font-extrabold text-[#e8bd66]">Quick Links</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-300">
              <Link href="/" className="transition hover:text-white">Home</Link>
              <Link href="/shop" className="transition hover:text-white">Shop Products</Link>
              <a href="#categories" className="transition hover:text-white">Categories</a>
              <a href="#about" className="transition hover:text-white">About Us</a>
              <a href="#contact" className="transition hover:text-white">Contact</a>
            </div>
          </div>

          <div>
            <h3 className="font-extrabold text-[#e8bd66]">Customer Services</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-300">
              <Link href="/cart" className="transition hover:text-white">Shopping Cart</Link>
              <Link href="/account" className="transition hover:text-white">My Account</Link>
              <Link href="/track-order" className="transition hover:text-white">Track Your Order</Link>
            </div>
          </div>

          <div>
            <h3 className="font-extrabold text-[#e8bd66]">Contact Details</h3>
            <p className="mt-5 text-sm leading-7 text-slate-300">
              209, Goodshed Road,<br />
              Ratnapura, Sri Lanka.
            </p>
            <a
              href="mailto:pradeepradioelectronics@gmail.com"
              className="mt-3 block break-all text-sm text-slate-300 transition hover:text-white"
            >
              pradeepradioelectronics@gmail.com
            </a>
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-5 text-center text-xs leading-6 text-slate-500">
          © {new Date().getFullYear()} Pradeep Radio Electronics & Sasandi Enterprises. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
