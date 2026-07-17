"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import CartDrawer from "./CartDrawer";

const nav = [
  { href: "/produits", label: "Catalogue" },
  { href: "/#categories", label: "Catégories" },
  { href: "/#club", label: "Bons plans" },
];

export default function Header() {
  const { count, open } = useCart();

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-18 max-w-7xl items-center gap-4 px-4 sm:gap-6 sm:px-6">
          <Link href="/" className="shrink-0 font-display text-xl font-extrabold tracking-tight">
            PRIV<span className="text-blood-500">DROP</span>
          </Link>

          {/* Recherche catalogue — soumission GET vers la boutique. */}
          <form action="/produits" className="hidden flex-1 justify-center sm:flex">
            <input
              type="search"
              name="q"
              placeholder="Rechercher un produit, une marque, une catégorie…"
              className="w-full max-w-xl rounded-lg border border-border bg-page px-4 py-2.5 text-sm outline-none transition-colors placeholder:text-text-soft focus:border-accent"
            />
          </form>

          <nav className="hidden shrink-0 gap-6 text-sm font-medium text-text-muted lg:flex">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-text"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/compte"
            className="ml-auto shrink-0 text-sm font-medium text-text-muted transition-colors hover:text-text sm:ml-0"
          >
            Compte
          </Link>
          <button
            type="button"
            onClick={open}
            className="relative shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            Panier
            {count > 0 && (
              <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full bg-text text-[11px] font-semibold text-white">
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
