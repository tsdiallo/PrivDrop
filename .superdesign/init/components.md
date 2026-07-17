# Shared UI components

PrivDrop uses Next.js App Router with React client/server components and custom Tailwind CSS styling. No external component library is used. The components below are the reusable product, rating, wishlist, cart-action, and catalogue-filter primitives.

## ProductCard

- File: `components/ProductCard.tsx`
- Description: Reusable catalogue card with product artwork, badge, rating, price, variants, and cart action.
- Key props: `product: Product`

```tsx
"use client";

import Link from "next/link";
import Stars from "./Stars";
import { useCart } from "@/lib/cart";
import { formatPrice, type Product } from "@/lib/products";

const badgeStyles: Record<string, { label: string; className: string }> = {
  new: { label: "New", className: "bg-gold-500 text-ink-950" },
  sale: { label: "Sale", className: "bg-blood-600 text-bone-100" },
  soldout: { label: "Épuisé", className: "bg-ink-700 text-bone-300" },
};

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const badge = product.badge ? badgeStyles[product.badge] : null;
  const soldOut = product.badge === "soldout";

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-ink-700/60 bg-ink-900 transition-all duration-300 hover:-translate-y-1 hover:border-blood-600/40 hover:shadow-[0_20px_40px_-20px_rgba(200,16,46,0.35)]">
      <Link href={`/produits/${product.slug}`} className="block">
        <div
          className="relative flex aspect-square items-center justify-center transition-transform duration-500 group-hover:scale-105"
          style={{
            background: `radial-gradient(circle at 50% 35%, ${product.art.from}, ${product.art.to} 75%)`,
          }}
        >
          {/* Placeholder visuel : remplacé par la photo produit détourée. */}
          <span aria-hidden className="select-none font-display text-8xl text-bone-100/80">
            {product.art.glyph}
          </span>
          {badge && (
            <span
              className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${badge.className}`}
            >
              {badge.label}
            </span>
          )}
        </div>
        <div className="p-4 pb-0">
          <p className="text-xs uppercase tracking-wider text-bone-300">{product.category}</p>
          <h3 className="mt-1 font-medium">{product.title}</h3>
          <div className="mt-1">
            <Stars stars={product.rating.stars} count={product.rating.count} size="text-xs" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg font-semibold text-gold-400">
              {formatPrice(product.priceEur)}
            </span>
            {product.compareAtEur && (
              <span className="text-sm text-bone-300 line-through">
                {formatPrice(product.compareAtEur)}
              </span>
            )}
          </div>
        </div>
      </Link>
      <div className="p-4 pt-0">
        {product.variants.length > 0 ? (
          <Link
            href={`/produits/${product.slug}`}
            className="mt-4 block w-full rounded-full bg-blood-600 py-2 text-center text-sm font-medium opacity-0 transition-all duration-300 group-hover:opacity-100 hover:bg-blood-500 max-sm:opacity-100"
          >
            Choisir une option
          </Link>
        ) : (
          <button
            type="button"
            disabled={soldOut}
            onClick={() => add(product.id)}
            className="mt-4 w-full rounded-full bg-blood-600 py-2 text-sm font-medium opacity-0 transition-all duration-300 group-hover:opacity-100 hover:bg-blood-500 disabled:cursor-not-allowed disabled:bg-ink-700 disabled:text-bone-300 max-sm:opacity-100"
          >
            {soldOut ? "Victime de son succès" : "Ajouter au panier"}
          </button>
        )}
      </div>
    </article>
  );
}
```

## Stars

- File: `components/Stars.tsx`
- Description: Compact accessible five-star rating display with optional review count.
- Key props: `stars: number`, `count?: number`, `size?: string`

```tsx
export default function Stars({
  stars,
  count,
  size = "text-sm",
}: {
  stars: number;
  count?: number;
  size?: string;
}) {
  const full = Math.round(stars);
  return (
    <span className={`inline-flex items-center gap-1.5 ${size}`}>
      <span aria-hidden className="tracking-tight text-gold-400">
        {"★".repeat(full)}
        <span className="text-ink-700">{"★".repeat(5 - full)}</span>
      </span>
      <span className="sr-only">{stars} étoiles sur 5</span>
      <span className="text-bone-300">
        {stars.toLocaleString("fr-FR")}
        {count !== undefined && <span className="text-bone-300/60"> ({count})</span>}
      </span>
    </span>
  );
}
```

## WishlistButton

- File: `components/WishlistButton.tsx`
- Description: Auth-aware favourite toggle used on product detail views.
- Key props: `productId: string`

```tsx
"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAccount } from "@/lib/use-account";
import type { PublicUser } from "@/lib/users-server";

export default function WishlistButton({ productId }: { productId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, setUser } = useAccount();
  const active = user?.wishlist.includes(productId) ?? false;

  async function toggle() {
    if (!user) {
      router.push(`/compte/connexion?next=${encodeURIComponent(pathname)}`);
      return;
    }
    const res = await fetch("/api/account/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    if (res.ok) setUser(((await res.json()) as { user: PublicUser }).user);
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      aria-pressed={active}
      title={active ? "Retirer des favoris" : "Ajouter aux favoris"}
      className={`flex size-12 shrink-0 items-center justify-center rounded-full border text-xl transition-colors ${
        active
          ? "border-blood-500 bg-blood-600/15 text-blood-400"
          : "border-ink-700 text-bone-300 hover:border-blood-500 hover:text-blood-400"
      }`}
    >
      {active ? "♥" : "♡"}
      <span className="sr-only">{active ? "Retirer des favoris" : "Ajouter aux favoris"}</span>
    </button>
  );
}
```

## AddToCart

- File: `components/AddToCart.tsx`
- Description: Product-detail purchase control with variant selection, quantity stepper, and cart opening.
- Key props: `product: Product`

```tsx
"use client";

import { useState } from "react";
import { useCart } from "@/lib/cart";
import { formatPrice, type Product } from "@/lib/products";

export default function AddToCart({ product }: { product: Product }) {
  const { setQty, lines, open } = useCart();
  const [qty, setLocalQty] = useState(1);
  const [variantId, setVariantId] = useState<string | null>(null);
  const hasVariants = product.variants.length > 0;

  const variant = variantId ? product.variants.find((v) => v.id === variantId) : null;
  const soldOut = (variant?.availability ?? product.availability) === "soldout";
  const needsVariant = hasVariants && !variantId;

  const handleAdd = () => {
    const existing =
      lines.find((l) => l.productId === product.id && l.variantId === variantId)?.qty ?? 0;
    setQty(product.id, variantId, existing + qty);
    open();
  };

  return (
    <div className="space-y-4">
      {hasVariants && (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Choix de l'option">
          {product.variants.map((v) => {
            const selected = variantId === v.id;
            const disabled = v.availability === "soldout";
            return (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => setVariantId(v.id)}
                className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                  selected
                    ? "border-gold-500 bg-gold-500/10 text-gold-400"
                    : disabled
                      ? "cursor-not-allowed border-ink-700 text-bone-300/40 line-through"
                      : "border-ink-700 text-bone-300 hover:border-bone-300 hover:text-bone-100"
                }`}
              >
                {v.title}
                {v.priceEur !== null && v.priceEur !== product.priceEur && (
                  <span className="ml-1.5 text-xs">{formatPrice(v.priceEur)}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center rounded-full border border-ink-700 text-lg">
          <button
            type="button"
            aria-label="Diminuer la quantité"
            onClick={() => setLocalQty((q) => Math.max(1, q - 1))}
            className="px-4 py-2 text-bone-300 hover:text-bone-100"
          >
            −
          </button>
          <span className="min-w-8 text-center">{qty}</span>
          <button
            type="button"
            aria-label="Augmenter la quantité"
            onClick={() => setLocalQty((q) => q + 1)}
            className="px-4 py-2 text-bone-300 hover:text-bone-100"
          >
            +
          </button>
        </div>
        <button
          type="button"
          disabled={soldOut || needsVariant}
          onClick={handleAdd}
          className="flex-1 rounded-full bg-blood-600 px-8 py-3 font-medium transition-all hover:scale-[1.02] hover:bg-blood-500 disabled:cursor-not-allowed disabled:scale-100 disabled:bg-ink-700 disabled:text-bone-300 sm:flex-none"
        >
          {soldOut
            ? "Victime de son succès"
            : needsVariant
              ? "Choisis une option"
              : "Ajouter au panier"}
        </button>
      </div>
    </div>
  );
}
```

## CatalogFilters

- File: `components/CatalogFilters.tsx`
- Description: Responsive catalogue search, category chips, result count, and sort selector.
- Key props: `q?: string`, `cat?: string`, `tri: SortKey`, `count: number`, `categories: Category[]`

```tsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Category, SortKey } from "@/lib/products";

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "pertinence", label: "Pertinence" },
  { value: "prix-asc", label: "Prix croissant" },
  { value: "prix-desc", label: "Prix décroissant" },
  { value: "note", label: "Meilleures notes" },
  { value: "nouveaute", label: "Nouveautés" },
];

function buildHref(params: { q?: string; cat?: string; tri?: string }): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.cat) search.set("cat", params.cat);
  if (params.tri && params.tri !== "pertinence") search.set("tri", params.tri);
  const qs = search.toString();
  return qs ? `/produits?${qs}` : "/produits";
}

export default function CatalogFilters({
  q,
  cat,
  tri,
  count,
  categories,
}: {
  q?: string;
  cat?: string;
  tri: SortKey;
  count: number;
  categories: Category[];
}) {
  const router = useRouter();

  return (
    <div className="mt-8 space-y-4">
      <form action="/produits" className="flex gap-2 sm:hidden">
        {cat && <input type="hidden" name="cat" value={cat} />}
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Rechercher…"
          className="w-full rounded-full border border-ink-700 bg-ink-900 px-5 py-2.5 text-sm outline-none focus:border-gold-500"
        />
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={buildHref({ q, tri })}
          className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
            !cat
              ? "border-gold-500/60 bg-gold-500/10 text-gold-400"
              : "border-ink-700 text-bone-300 hover:border-ink-700/30 hover:text-bone-100"
          }`}
        >
          Tout
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={buildHref({ q, cat: c.slug, tri })}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              cat === c.slug
                ? "border-gold-500/60 bg-gold-500/10 text-gold-400"
                : "border-ink-700 text-bone-300 hover:border-ink-700/30 hover:text-bone-100"
            }`}
          >
            {c.title}
          </Link>
        ))}

        <span className="ml-auto flex items-center gap-3 text-sm text-bone-300">
          {count} résultat{count > 1 ? "s" : ""}
          <select
            value={tri}
            onChange={(e) => router.push(buildHref({ q, cat, tri: e.target.value }))}
            aria-label="Trier par"
            className="rounded-full border border-ink-700 bg-ink-900 px-3 py-1.5 text-sm outline-none focus:border-gold-500"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </span>
      </div>

      {q && (
        <p className="text-sm text-bone-300">
          Recherche : « <span className="text-bone-100">{q}</span> » —{" "}
          <Link href={buildHref({ cat, tri })} className="text-gold-400 hover:underline">
            effacer
          </Link>
        </p>
      )}
    </div>
  );
}
```
