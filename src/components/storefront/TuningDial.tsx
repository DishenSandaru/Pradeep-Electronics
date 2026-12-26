"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { categories } from "./categories";
import Icon from "./Icon";

const TICKS = 61;

/** A radio faceplate that tunes between the shop's categories. */
export default function TuningDial() {
  const [active, setActive] = useState(1);
  const category = categories[active];
  const position = ((active + 0.5) / categories.length) * 100;

  return (
    <div className="sf-card overflow-hidden border-gold/40">
      <div className="bg-deep px-4 pb-4 pt-6 sm:px-6">
        <div aria-hidden="true">
          <div className="flex justify-between text-xs tabular-nums text-dim">
            {[88, 92, 96, 100, 104, 108].map((mark) => (
              <span key={mark}>{mark}</span>
            ))}
          </div>
          <div className="relative mt-3 h-14">
            <svg
              viewBox="0 0 600 56"
              preserveAspectRatio="none"
              className="h-full w-full text-gold/40"
            >
              {Array.from({ length: TICKS }, (_, i) => (
                <line
                  key={i}
                  x1={i * 10}
                  x2={i * 10}
                  y1={i % 10 === 0 ? 12 : i % 5 === 0 ? 24 : 34}
                  y2={56}
                  stroke="currentColor"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
            <span
              className="absolute -top-1 bottom-0 w-0.5 -translate-x-1/2 bg-gold-light transition-[left] duration-500 ease-out"
              style={{ left: `${position}%` }}
            />
          </div>
        </div>

        <div
          role="group"
          aria-label="Tune to a category"
          className="mt-2 grid grid-cols-6"
        >
          {categories.map((item, index) => (
            <button
              key={item.slug}
              type="button"
              aria-pressed={index === active}
              aria-label={item.name}
              onClick={() => setActive(index)}
              className={`flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1.5 text-xs transition ${
                index === active
                  ? "text-gold-light"
                  : "text-dim hover:text-snow"
              }`}
            >
              <Icon name={item.icon} />
              <span className="hidden sm:block">{item.short}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="relative isolate flex min-h-44 items-end justify-between gap-5 overflow-hidden border-t border-gold/20 p-5 sm:p-7">
        <Image
          src={category.image}
          alt={`${category.name} tuner preview`}
          fill
          sizes="(min-width: 1024px) 40vw, 100vw"
          loading="lazy"
          className="object-cover"
        />
        <span className="absolute inset-0 bg-gradient-to-r from-[#0a0a0b]/92 via-[#0a0a0b]/78 to-[#0a0a0b]/60" />
        <div aria-live="polite" className="relative z-10 min-w-0">
          <p className="sf-display text-xl sm:text-2xl">{category.name}</p>
          <p className="mt-2 min-h-12 text-sm leading-6 text-mist">
            {category.description}
          </p>
          <Link
            href={`/shop?category=${category.slug}`}
            className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-gold-light underline-offset-4 hover:underline"
          >
            See products <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setActive((active + 1) % categories.length)}
          aria-label="Next category"
          className="relative z-10 h-20 w-20 shrink-0 cursor-pointer border border-gold/60 bg-[linear-gradient(145deg,#242225,#0a0a0b)] transition hover:border-gold sm:h-24 sm:w-24"
        >
          <span
            className="absolute inset-2 border border-line transition-transform duration-500 ease-out"
            style={{ transform: `rotate(${active * 50 - 125}deg)` }}
          >
            <span className="absolute left-1/2 top-1.5 h-4 w-1 -translate-x-1/2 bg-gold-light" />
          </span>
        </button>
      </div>
    </div>
  );
}
