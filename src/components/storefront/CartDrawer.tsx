"use client";

import Link from "next/link";
import { useRef } from "react";
import { removeFromCart, updateCartQuantity } from "@/lib/cart";
import { cartInquiryLink, formatPrice } from "@/lib/storefront";
import { useCart } from "@/lib/use-cart";
import Icon from "./Icon";
import QuantityStepper from "./QuantityStepper";
import StoreImage from "./StoreImage";

export default function CartDrawer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const { items, subtotal, totalQuantity } = useCart();

  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        aria-label={`Open cart, ${totalQuantity} ${totalQuantity === 1 ? "item" : "items"}`}
        className="relative flex h-11 w-11 cursor-pointer items-center justify-center text-snow transition hover:bg-raised hover:text-gold-light"
      >
        <Icon name="cart" className="h-6 w-6" />
        {totalQuantity > 0 && (
          <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center bg-gold px-1 text-xs font-bold tabular-nums text-night">
            {totalQuantity > 99 ? "99+" : totalQuantity}
          </span>
        )}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="cart-drawer-title"
        className="sf-drawer"
        onClick={(event) => {
          // A click on the dialog element itself is a click on the backdrop.
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="cart-drawer-title" className="sf-display text-lg">
            Your cart{" "}
            <span className="tabular-nums text-dim">({totalQuantity})</span>
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close cart"
            className="flex h-11 w-11 cursor-pointer items-center justify-center text-mist hover:bg-raised hover:text-snow"
          >
            <Icon name="close" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <Icon name="cart" className="h-10 w-10 text-dim" />
            <p className="mt-5 text-lg font-semibold">Your cart is empty</p>
            <p className="mt-2 text-sm text-mist">
              Products you add will appear here.
            </p>
            <Link href="/shop" onClick={close} className="sf-btn sf-btn-gold mt-6">
              Browse products
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {items.map((item) => (
                <li key={item.productId} className="flex gap-4 py-5">
                  <StoreImage
                    src={item.imageUrl}
                    alt=""
                    className="h-20 w-20 shrink-0"
                    imageClassName="p-1.5"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={close}
                      className="line-clamp-2 text-sm font-semibold hover:text-gold-light"
                    >
                      {item.name}
                    </Link>
                    <p className="sf-price mt-1 text-sm text-mist">
                      {formatPrice(item.unitPrice)}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <QuantityStepper
                        name={item.name}
                        quantity={item.quantity}
                        onChange={(quantity) =>
                          updateCartQuantity(item.productId, quantity)
                        }
                      />
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        aria-label={`Remove ${item.name}`}
                        className="min-h-10 cursor-pointer text-sm text-bad underline-offset-4 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-line bg-panel px-5 py-5">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-sm text-mist">Subtotal</span>
                <span className="sf-price text-xl font-bold">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <p className="mt-1 text-xs text-dim">
                Delivery or free shop pickup is chosen at checkout.
              </p>
              <Link
                href="/checkout"
                onClick={close}
                className="sf-btn sf-btn-gold mt-4 w-full"
              >
                Go to checkout
              </Link>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/cart" onClick={close} className="sf-btn sf-btn-line">
                  View cart
                </Link>
                <a href={cartInquiryLink(items)} className="sf-btn sf-btn-line">
                  Ask the shop
                </a>
              </div>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
