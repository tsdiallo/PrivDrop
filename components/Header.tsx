"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import CartDrawer from "./CartDrawer";

const nav = [
  { href: "/produits", label: "Boutique" },
  { href: "/#categories", label: "Collections" },
  { href: "/#histoire", label: "Notre histoire" },
  { href: "/#club", label: "Club VIP" },
];

export default function Header() {
  const { count, open } = useCart();

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-ink-700/60 bg-ink-950/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="font-display text-2xl tracking-widest">
            PRIV<span className="text-blood-500">DROP</span>
          </Link>
          <nav className="hidden gap-8 text-sm text-bone-300 md:flex">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-bone-100"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={open}
            className="relative rounded-full border border-gold-500/50 px-4 py-1.5 text-sm text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950"
          >
            Panier
            {count > 0 && (
              <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full bg-blood-600 text-[11px] font-semibold text-bone-100">
                {count}
              </span>
            )}
          </button>
        </div>
      </header>
      <CartDrawer />
    </>
  );
}
