"use client";

import Link from "next/link";
import Stars from "./Stars";
import { useCart } from "@/lib/cart";
import { formatPrice, type Product } from "@/lib/products";

const badgeStyles: Record<string, { label: string; className: string }> = {
  new: { label: "Nouveau", className: "bg-accent-soft text-accent" },
  sale: { label: "Promotion", className: "bg-accent text-white" },
  soldout: { label: "Épuisé", className: "bg-surface-subtle text-text-muted" },
};

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const badge = product.badge ? badgeStyles[product.badge] : null;
  const soldOut = product.badge === "soldout";

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[0_18px_42px_-28px_rgba(37,48,47,0.45)]">
      <Link href={`/produits/${product.slug}`} className="flex flex-1 flex-col">
        <div
          className="relative flex aspect-square items-center justify-center overflow-hidden transition-transform duration-200"
          style={{
            background: "linear-gradient(145deg, #eeece7, #ffffff 78%)",
          }}
        >
          <span aria-hidden className="select-none font-display text-sm font-bold uppercase tracking-[0.28em] text-text-soft/70">
            PrivDrop
          </span>
          {badge && (
            <span
              className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${badge.className}`}
            >
              {badge.label}
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-4 pb-0">
          <p className="text-xs font-medium uppercase tracking-wider text-text-muted">{product.category}</p>
          <h3 className="mt-1 min-h-10 text-sm font-semibold leading-5 text-text">{product.title}</h3>
          <div className="mt-1">
            <Stars stars={product.rating.stars} count={product.rating.count} size="text-xs" />
          </div>
          <div className="mt-auto flex items-baseline gap-2 pt-3">
            <span className="font-display text-lg font-bold text-accent">
              {formatPrice(product.priceEur)}
            </span>
            {product.compareAtEur && (
              <span className="text-sm text-text-soft line-through">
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
            className="mt-4 block w-full rounded-lg bg-accent py-2.5 text-center text-sm font-semibold text-white opacity-0 transition-all duration-300 group-hover:opacity-100 hover:bg-accent-hover max-sm:opacity-100"
          >
            Choisir une option
          </Link>
        ) : (
          <button
            type="button"
            disabled={soldOut}
            onClick={() => add(product.id)}
            className="mt-4 w-full rounded-lg bg-accent py-2.5 text-sm font-semibold text-white opacity-0 transition-all duration-300 group-hover:opacity-100 hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-text-soft max-sm:opacity-100"
          >
            {soldOut ? "Victime de son succès" : "Ajouter au panier"}
          </button>
        )}
      </div>
    </article>
  );
}
