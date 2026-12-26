"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import { categories } from "./categories";
import Icon from "./Icon";
import SectionIndex from "./SectionIndex";

export default function CategoryIndex() {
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
    <section id="categories" className="sf-rule bg-night">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <SectionIndex>Browse the range</SectionIndex>
            <h2 className="sf-display mt-4 text-4xl sm:text-5xl">
              Shop by category
            </h2>
          </div>
          <div className="w-full sm:max-w-xs">
            <label htmlFor="category-search" className="sr-only">
              Search categories
            </label>
            <input
              id="category-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search categories..."
              className="sf-input"
            />
          </div>
        </div>

        {filteredCategories.length === 0 ? (
          <p className="sf-card mt-10 px-5 py-12 text-center text-sm text-mist">
            No matching categories found. Try another search.
          </p>
        ) : (
          <ul className="mt-12 grid border-t border-gold/20 md:grid-cols-2 md:gap-x-12">
            {filteredCategories.map((category) => {
              return (
                <li key={category.slug} className="border-b border-gold/20">
                  <Link
                    href={`/shop?category=${category.slug}`}
                    className="group relative isolate flex min-h-32 items-center gap-5 overflow-hidden px-5 py-7"
                  >
                    <Image
                      src={category.image}
                      alt={`${category.name} category preview`}
                      fill
                      sizes="(min-width: 768px) 50vw, 100vw"
                      loading="lazy"
                      className="object-cover transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    />
                    <span className="absolute inset-0 bg-gradient-to-r from-[#0a0a0b]/90 via-[#0a0a0b]/75 to-[#0a0a0b]/60" />
                    <span className="relative z-10 flex w-full items-center gap-5">
                      <Icon
                        name={category.icon}
                        className="h-8 w-8 text-gold"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-lg font-semibold transition group-hover:text-gold-light">
                          {category.name}
                        </span>
                        <span className="mt-1 block text-sm leading-6 text-mist">
                          {category.description}
                        </span>
                      </span>
                      <Icon
                        name="arrow"
                        className="h-5 w-5 text-dim transition group-hover:translate-x-1 group-hover:text-gold-light"
                      />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <Link
          href="/shop?category=electronic-components"
          className="group relative mt-12 block aspect-[16/7] overflow-hidden border border-gold/20"
        >
          <Image
            src="/images/resistors-img.jpg"
            alt="Resistors and electronic hardware"
            fill
            sizes="(min-width: 1024px) 80vw, 100vw"
            loading="lazy"
            className="object-cover transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
          <span className="absolute inset-0 bg-gradient-to-r from-[#0a0a0b]/90 via-[#0a0a0b]/75 to-[#0a0a0b]/60" />
          <span className="relative z-10 flex h-full flex-col justify-end p-6 sm:p-8">
            <span className="sf-display text-3xl text-snow">
              Hardware essentials
            </span>
            <span className="mt-2 max-w-xl text-sm leading-6 text-mist">
              Components, resistors and the parts behind every build.
            </span>
          </span>
        </Link>

        <Link href="/shop" className="sf-btn sf-btn-line mt-10">
          View all products
        </Link>
      </div>
    </section>
  );
}
