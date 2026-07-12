"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import CartDrawer from "./CartDrawer";

const nav = [
  { href: "/produits", label: "Boutique" },
  { href: "/#categories", label: "Collections" },
  { href: "/#club", label: "Club VIP" },
];

export default function Header() {
  const { count, open } = useCart();

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-ink-700/60 bg-ink-950/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:gap-6 sm:px-6">
          <Link href="/" className="shrink-0 font-display text-2xl tracking-widest">
            PRIV<span className="text-blood-500">DROP</span>
          </Link>

          {/* Recherche catalogue — soumission GET vers la boutique. */}
          <form action="/produits" className="hidden flex-1 justify-center sm:flex">
            <input
              type="search"
              name="q"
              placeholder="Rechercher une figurine, un katana…"
              className="w-full max-w-md rounded-full border border-ink-700 bg-ink-900 px-5 py-2 text-sm outline-none transition-colors placeholder:text-bone-300/50 focus:border-gold-500"
            />
          </form>

          <nav className="hidden shrink-0 gap-6 text-sm text-bone-300 lg:flex">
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
          <Link
            href="/compte"
            className="ml-auto shrink-0 text-sm text-bone-300 transition-colors hover:text-bone-100 sm:ml-0"
          >
            Compte
          </Link>
          <button
            type="button"
            onClick={open}
            className="relative shrink-0 rounded-full border border-gold-500/50 px-4 py-1.5 text-sm text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950"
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
