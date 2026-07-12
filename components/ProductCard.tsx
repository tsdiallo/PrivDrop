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
