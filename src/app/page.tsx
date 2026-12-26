import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import CategoryIndex from "@/components/storefront/CategoryIndex";
import Icon, { type IconName } from "@/components/storefront/Icon";
import LatestProducts, {
  LatestProductsSkeleton,
} from "@/components/storefront/LatestProducts";
import SectionIndex from "@/components/storefront/SectionIndex";
import StoreShell from "@/components/storefront/StoreShell";
import TuningDial from "@/components/storefront/TuningDial";
import { STORE_EMAIL, STORE_MAP_URL, whatsappLink } from "@/lib/storefront";

const storeHighlights: { icon: IconName; title: string; description: string }[] =
  [
    {
      icon: "truck",
      title: "Islandwide delivery",
      description: "Delivery options for customers across Sri Lanka.",
    },
    {
      icon: "store",
      title: "Shop pickup",
      description: "Order online and collect from our Ratnapura store.",
    },
    {
      icon: "bank",
      title: "Bank transfer",
      description: "A convenient payment option for online orders.",
    },
  ];

const orderingSteps = [
  {
    title: "Place your order",
    description:
      "Add products to your cart, then choose delivery or shop pickup at checkout.",
  },
  {
    title: "We confirm the stock",
    description:
      "Our team checks availability and contacts you. Please wait for this before making a bank transfer.",
  },
  {
    title: "Pay the way you chose",
    description:
      "The payment methods available for your order are shown at checkout.",
  },
  {
    title: "Receive or collect",
    description:
      "Follow each stage with your order number and phone number on the tracking page.",
  },
];

export default function Home() {
  return (
    <StoreShell>
      <section id="home" className="relative isolate overflow-hidden bg-night">
        <Image
          src="/images/homepage-img.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0b]/92 via-[#0a0a0b]/78 to-[#0a0a0b]/60" />
        <div className="relative z-10 mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.08fr_0.92fr] lg:gap-20 lg:px-8 lg:py-28">
          <div className="min-w-0 self-center">
            <h1 className="sf-display max-w-3xl text-[3.25rem] leading-[0.92] sm:text-7xl xl:text-[5.75rem]">
              Your trusted
              <br />
              <span className="text-gold-light">electronics partner.</span>
            </h1>
            <p className="mt-8 max-w-xl text-base leading-7 text-mist sm:text-lg sm:leading-8">
              Components, audio, appliances and everyday essentials from
              Pradeep Radio Electronics &amp; Sasandi Enterprises. Shop clear
              LKR prices, with islandwide delivery or collection from
              Goodshed Road.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="sf-btn sf-btn-gold !min-h-12 !px-7"
              >
                Explore the collection
              </Link>
              <a
                href="#contact"
                className="sf-btn sf-btn-line !min-h-12 !px-7"
              >
                Speak with our store
              </a>
            </div>
          </div>
          <div className="min-w-0 border-l border-gold/40 pl-5 sm:pl-8">
            <TuningDial />
          </div>
        </div>
      </section>

      <section
        aria-label="Delivery and payment"
        className="sf-rule bg-deep"
      >
        <ul className="mx-auto grid max-w-7xl px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
          {storeHighlights.map((item) => (
            <li
              key={item.title}
              className="flex items-start gap-5 border-b border-gold/20 py-8 last:border-b-0 sm:border-b-0 sm:border-r sm:px-8 sm:first:pl-0 sm:last:border-r-0 sm:last:pr-0"
            >
              <Icon name={item.icon} className="h-6 w-6 shrink-0 text-gold" />
              <div>
                <h2 className="sf-display text-xl">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-mist">
                  {item.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <Suspense fallback={<LatestProductsSkeleton />}>
        <LatestProducts />
      </Suspense>

      <CategoryIndex />

      <section id="ordering" className="sf-rule bg-deep">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <SectionIndex>A straightforward process</SectionIndex>
          <h2 className="sf-display mt-4 text-4xl sm:text-5xl">
            How ordering works
          </h2>
          <ol className="mt-12 grid border-t border-line sm:grid-cols-2 lg:grid-cols-4">
            {orderingSteps.map((step, index) => (
              <li
                key={step.title}
                className="border-b border-line py-7 sm:border-r sm:px-7 sm:first:pl-0 sm:nth-[2]:border-r-0 lg:border-b-0 lg:nth-[2]:border-r lg:last:border-r-0 lg:last:pr-0"
              >
                <span className="sf-display text-4xl text-gold">
                  {index + 1}
                </span>
                <h3 className="mt-5 text-base font-semibold">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-mist">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
          <Link
            href="/track-order"
            className="sf-btn sf-btn-line mt-10"
          >
            Track an order
          </Link>
        </div>
      </section>

      <section id="about" className="sf-rule relative isolate overflow-hidden bg-umber">
        <Image
          src="/images/circuit-img.jpg"
          alt=""
          fill
          sizes="100vw"
          loading="lazy"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0b]/90 via-[#0a0a0b]/75 to-[#0a0a0b]/60" />
        <div className="relative z-10 mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:px-8">
          <div>
            <SectionIndex>Established in Ratnapura</SectionIndex>
            <h2 className="sf-display mt-4 text-4xl sm:text-5xl">
              Your trusted electronics partner
            </h2>
            <p className="mt-6 max-w-xl leading-7 text-mist">
              Pradeep Radio Electronics &amp; Sasandi Enterprises is based in
              Ratnapura, Sri Lanka. We aim to make electronics and everyday
              electrical products easier to discover and purchase.
            </p>
            <p className="mt-4 max-w-xl leading-7 text-mist">
              Whether you are looking for electronic components, audio equipment,
              fan accessories or household appliances, explore our product range
              and contact us for assistance.
            </p>
          </div>

          <div className="sf-card group relative isolate overflow-hidden border-gold/20 p-7 sm:p-9">
            <Image
              src="/images/location-img.jpg"
              alt="Goodshed Road store and pickup location in Ratnapura"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              loading="lazy"
              className="object-cover transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
            <span className="absolute inset-0 bg-gradient-to-r from-[#0a0a0b]/92 via-[#0a0a0b]/78 to-[#0a0a0b]/60" />
            <div className="relative z-10">
              <Icon name="pin" className="h-8 w-8 text-gold" />
              <h3 className="sf-display mt-5 text-2xl">Visit our store</h3>
              <address className="mt-3 not-italic leading-7 text-mist">
                209, Goodshed Road,
                <br />
                Ratnapura, Sri Lanka
              </address>
              <p className="mt-5 border-t border-gold/20 pt-5 leading-7">
                Quality products. Helpful service. Trusted support.
              </p>
              <a
                href={STORE_MAP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="sf-btn sf-btn-line mt-6"
              >
                Find our location
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="contact" className="sf-rule bg-night">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-16 sm:px-6 sm:py-20 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <SectionIndex>Personal assistance</SectionIndex>
            <h2 className="sf-display mt-4 text-4xl sm:text-5xl">
              Looking for something?
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-mist">
              Contact our store for product information, availability and
              assistance with your electronics requirements.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="sf-btn sf-btn-gold"
              >
                <Icon name="chat" /> WhatsApp us
              </a>
            )}
            <a
              href={`mailto:${STORE_EMAIL}`}
              className={`sf-btn ${whatsappLink ? "sf-btn-line" : "sf-btn-gold"}`}
            >
              <Icon name="mail" /> Email our store
            </a>
            <Link href="/shop" className="sf-btn sf-btn-line">
              Browse products
            </Link>
          </div>
        </div>
      </section>
    </StoreShell>
  );
}
