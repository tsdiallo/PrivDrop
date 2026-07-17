# Shared layouts and navigation

## RootLayout

- File: `app/layout.tsx`
- Description: Global HTML/body shell, French locale, display/body fonts, metadata, and global CSS import.

```tsx
import type { Metadata } from "next";
import { Bebas_Neue, Inter } from "next/font/google";
import "./globals.css";

const display = Bebas_Neue({
  variable: "--font-display",
  weight: "400",
  subsets: ["latin"],
});

const body = Inter({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PrivDrop — L'arsenal Shonen premium",
  description:
    "Figurines, vêtements, katanas déco et accessoires inspirés de l'univers Shonen. Livraison suivie, retours 30 jours, paiement CB et mobile money.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
```

## SiteLayout

- File: `app/(site)/layout.tsx`
- Description: Shared storefront shell that provides cart state and wraps every public page with the sticky header, flexible main region, and footer.

```tsx
import { CartProvider } from "@/lib/cart";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </CartProvider>
  );
}
```

## Header

- File: `components/Header.tsx`
- Description: Sticky storefront header with logo, desktop search, primary navigation, account link, cart count, and the shared cart drawer.

```tsx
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
```

## CartDrawer

- File: `components/CartDrawer.tsx`
- Description: Global storefront side drawer rendered by the header; includes overlay, shipping threshold, line-item controls, subtotal, and checkout navigation.

```tsx
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FREE_SHIPPING_THRESHOLD_EUR, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/products";

export default function CartDrawer() {
  const { lines, subtotalEur, isOpen, close, setQty, remove } = useCart();
  const [threshold, setThreshold] = useState(FREE_SHIPPING_THRESHOLD_EUR);

  useEffect(() => {
    fetch("/api/shop-config")
      .then(async (res) => {
        if (!res.ok) return;
        const { config } = (await res.json()) as {
          config: { freeShippingThresholdEur: number };
        };
        setThreshold(config.freeShippingThresholdEur);
      })
      .catch(() => undefined);
  }, []);

  const remaining = Math.max(0, threshold - subtotalEur);
  const progress = Math.min(100, (subtotalEur / threshold) * 100);

  return (
    <div
      className={`fixed inset-0 z-[60] transition-[visibility] ${isOpen ? "visible" : "invisible delay-300"}`}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        aria-label="Fermer le panier"
        onClick={close}
        className={`absolute inset-0 bg-ink-950/70 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-ink-700/60 bg-ink-900 transition-transform duration-300 ${isOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        <header className="flex items-center justify-between border-b border-ink-700/60 px-6 py-4">
          <h2 className="font-display text-2xl tracking-wide">Ton arsenal</h2>
          <button
            type="button"
            onClick={close}
            className="rounded-full border border-ink-700 px-3 py-1 text-sm text-bone-300 transition-colors hover:border-bone-300 hover:text-bone-100"
          >
            Fermer ✕
          </button>
        </header>

        <div className="border-b border-ink-700/60 px-6 py-3">
          <p className="text-xs text-bone-300">
            {remaining > 0 ? (
              <>
                Plus que <span className="font-semibold text-gold-400">{formatPrice(remaining)}</span>{" "}
                pour la livraison offerte
              </>
            ) : (
              <span className="font-semibold text-gold-400">Livraison offerte débloquée ⚔️</span>
            )}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-700">
            <div
              className="h-full rounded-full bg-gold-500 transition-[width] duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {lines.length === 0 ? (
            <p className="py-12 text-center text-sm text-bone-300">
              Ton panier est vide. La légende attend.
            </p>
          ) : (
            <ul className="space-y-4">
              {lines.map(({ product, variant, variantId, qty, unitPriceEur }) => (
                <li key={`${product.id}:${variantId ?? ""}`} className="flex gap-4">
                  <div
                    className="flex size-20 shrink-0 items-center justify-center rounded-xl border border-ink-700/60"
                    style={{
                      background: `radial-gradient(circle at 50% 35%, ${product.art.from}, ${product.art.to} 75%)`,
                    }}
                  >
                    <span aria-hidden className="font-display text-3xl text-bone-100/80">
                      {product.art.glyph}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col">
                    <p className="text-sm font-medium">{product.title}</p>
                    {variant && <p className="text-xs text-bone-300">{variant.title}</p>}
                    <p className="mt-0.5 text-sm text-gold-400">{formatPrice(unitPriceEur)}</p>
                    <div className="mt-auto flex items-center gap-3 text-sm">
                      <div className="flex items-center rounded-full border border-ink-700">
                        <button
                          type="button"
                          aria-label="Retirer un exemplaire"
                          onClick={() => setQty(product.id, variantId, qty - 1)}
                          className="px-3 py-1 text-bone-300 hover:text-bone-100"
                        >
                          −
                        </button>
                        <span className="min-w-6 text-center">{qty}</span>
                        <button
                          type="button"
                          aria-label="Ajouter un exemplaire"
                          onClick={() => setQty(product.id, variantId, qty + 1)}
                          className="px-3 py-1 text-bone-300 hover:text-bone-100"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(product.id, variantId)}
                        className="text-xs text-bone-300 underline-offset-2 hover:text-blood-400 hover:underline"
                      >
                        Retirer
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="border-t border-ink-700/60 px-6 py-5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-bone-300">Sous-total</span>
            <span className="text-lg font-semibold text-gold-400">{formatPrice(subtotalEur)}</span>
          </div>
          <Link
            href="/commande"
            onClick={close}
            aria-disabled={lines.length === 0}
            className={`mt-4 block rounded-full py-3 text-center font-medium transition-colors ${
              lines.length === 0
                ? "pointer-events-none bg-ink-700 text-bone-300"
                : "bg-blood-600 hover:bg-blood-500"
            }`}
          >
            Passer commande
          </Link>
          <p className="mt-3 text-center text-[11px] text-bone-300">
            Paiement sécurisé — CB · Apple Pay · PayPal · Orange Money · MTN MoMo · Wave
          </p>
        </footer>
      </aside>
    </div>
  );
}
```

## Footer

- File: `components/Footer.tsx`
- Description: Global storefront footer with reassurance messages, shop/help/legal navigation, branding, copyright, and payment badges.

```tsx
const reassurance = [
  { title: "Livraison suivie", detail: "Numéro de tracking sur chaque commande" },
  { title: "Retours 30 jours", detail: "Satisfait ou remboursé, sans discussion" },
  { title: "Paiement sécurisé", detail: "CB, Apple Pay, PayPal & mobile money" },
];

const links: Record<string, { label: string; href: string }[]> = {
  Boutique: [
    { label: "Figurines", href: "/produits?cat=figurines" },
    { label: "Vêtements", href: "/produits?cat=vetements" },
    { label: "Katanas", href: "/produits?cat=katanas" },
    { label: "Accessoires", href: "/produits?cat=accessoires" },
  ],
  Aide: [
    { label: "FAQ", href: "/infos/faq" },
    { label: "Suivi de commande", href: "/compte/commandes" },
    { label: "Livraison & retours", href: "/infos/livraison-retours" },
  ],
  Légal: [
    { label: "CGV", href: "/infos/cgv" },
    { label: "Mentions légales", href: "/infos/mentions-legales" },
    { label: "Confidentialité", href: "/infos/confidentialite" },
  ],
};

const payments = ["Visa", "Mastercard", "Apple Pay", "PayPal", "Orange Money", "MTN MoMo", "Wave"];

export default function Footer() {
  return (
    <footer className="border-t border-ink-700/60 bg-ink-900">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-6 border-b border-ink-700/60 pb-10 sm:grid-cols-3">
          {reassurance.map((item) => (
            <div key={item.title}>
              <h3 className="font-medium text-gold-400">{item.title}</h3>
              <p className="mt-1 text-sm text-bone-300">{item.detail}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-8 py-10 sm:grid-cols-4">
          <div>
            <p className="font-display text-2xl tracking-widest">
              PRIV<span className="text-blood-500">DROP</span>
            </p>
            <p className="mt-2 text-sm text-bone-300">L&apos;arsenal Shonen premium.</p>
          </div>
          {Object.entries(links).map(([section, items]) => (
            <div key={section}>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-bone-300">
                {section}
              </h3>
              <ul className="mt-3 space-y-2 text-sm">
                {items.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="text-bone-300 transition-colors hover:text-bone-100"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col items-center justify-between gap-4 border-t border-ink-700/60 pt-8 sm:flex-row">
          <p className="text-xs text-bone-300">
            © {new Date().getFullYear()} PrivDrop. Produits officiels ou créations
            originales — aucune contrefaçon.
          </p>
          <ul className="flex flex-wrap justify-center gap-2">
            {payments.map((p) => (
              <li
                key={p}
                className="rounded border border-ink-700 px-2 py-1 text-[11px] text-bone-300"
              >
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
```

## CompteLayout

- File: `app/(site)/compte/layout.tsx`
- Description: Auth-gated customer account shell with responsive section navigation; the login page bypasses the guard and navigation.

```tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Coquille de l'espace client : garde d'authentification + sous-navigation.
// La page de connexion vit sous le même segment mais échappe à la garde.

const links = [
  { href: "/compte", label: "Aperçu" },
  { href: "/compte/commandes", label: "Mes commandes" },
  { href: "/compte/adresses", label: "Adresses" },
  { href: "/compte/favoris", label: "Favoris" },
  { href: "/compte/parametres", label: "Paramètres" },
];

export default function CompteLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/compte/connexion";
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (isLoginPage) return;
    let cancelled = false;
    fetch("/api/auth/me").then((res) => {
      if (cancelled) return;
      if (res.status === 401) {
        router.replace(`/compte/connexion?next=${encodeURIComponent(pathname)}`);
      } else {
        setChecked(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isLoginPage, pathname, router]);

  if (isLoginPage) return <>{children}</>;
  if (!checked) {
    return <p className="mx-auto max-w-6xl px-4 py-16 text-bone-300 sm:px-6">Chargement…</p>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="text-sm uppercase tracking-[0.3em] text-gold-400">Espace client</p>
      <div className="mt-4 flex flex-col gap-8 md:flex-row">
        <nav className="flex gap-1 overflow-x-auto text-sm md:w-52 md:shrink-0 md:flex-col">
          {links.map((link) => {
            const active =
              link.href === "/compte" ? pathname === "/compte" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap rounded-lg px-3 py-2 transition-colors ${
                  active
                    ? "bg-blood-600/15 text-bone-100"
                    : "text-bone-300 hover:bg-ink-800 hover:text-bone-100"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
```

## AdminLayout

- File: `app/admin/layout.tsx`
- Description: Responsive back-office shell with non-indexable metadata, branded sidebar, admin navigation, and main content region.

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = {
  title: "Back office — PrivDrop",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-ink-700/60 bg-ink-900 md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-4 md:block">
          <Link href="/admin" className="font-display text-xl tracking-widest">
            PRIV<span className="text-blood-500">DROP</span>
            <span className="ml-2 rounded bg-ink-700 px-1.5 py-0.5 text-[10px] font-sans tracking-normal text-bone-300">
              ADMIN
            </span>
          </Link>
        </div>
        <AdminNav />
      </aside>
      <main className="flex-1 px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
```

## AdminNav

- File: `components/admin/AdminNav.tsx`
- Description: Responsive back-office navigation with active state, storefront return link, and logout action.

```tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/produits", label: "Produits" },
  { href: "/admin/import", label: "Import produit" },
  { href: "/admin/fournisseurs", label: "Fournisseurs" },
  { href: "/admin/commandes", label: "Commandes" },
  { href: "/admin/clients", label: "Clients" },
  { href: "/admin/promotions", label: "Promotions" },
  { href: "/admin/contenu", label: "Contenu" },
  { href: "/admin/parametres", label: "Paramètres" },
  { href: "/admin/activite", label: "Activité" },
  { href: "/admin/integrations", label: "Intégrations API" },
  { href: "/admin/equipe", label: "Équipe" },
];

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.push("/admin/login");
  }

  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 text-sm md:flex-col md:pb-0">
      {links.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`whitespace-nowrap rounded-lg px-3 py-2 transition-colors ${
              active
                ? "bg-blood-600/15 text-bone-100"
                : "text-bone-300 hover:bg-ink-800 hover:text-bone-100"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
      <div className="md:mt-6 md:border-t md:border-ink-700/60 md:pt-4">
        <Link
          href="/"
          className="block whitespace-nowrap rounded-lg px-3 py-2 text-bone-300 transition-colors hover:bg-ink-800 hover:text-bone-100"
        >
          ← Voir la boutique
        </Link>
        <button
          type="button"
          onClick={logout}
          className="block w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-bone-300 transition-colors hover:bg-ink-800 hover:text-blood-400"
        >
          Se déconnecter
        </button>
      </div>
    </nav>
  );
}
```
