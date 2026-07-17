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
                className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                  selected
                    ? "border-accent bg-accent-soft text-accent"
                    : disabled
                      ? "cursor-not-allowed border-border bg-surface-subtle text-text-soft line-through"
                      : "border-border bg-white text-text-muted hover:border-border-strong hover:text-text"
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
        <div className="flex items-center rounded-lg border border-border bg-white text-lg">
          <button
            type="button"
            aria-label="Diminuer la quantité"
            onClick={() => setLocalQty((q) => Math.max(1, q - 1))}
            className="px-4 py-2 text-text-muted hover:text-text"
          >
            −
          </button>
          <span className="min-w-8 text-center">{qty}</span>
          <button
            type="button"
            aria-label="Augmenter la quantité"
            onClick={() => setLocalQty((q) => q + 1)}
            className="px-4 py-2 text-text-muted hover:text-text"
          >
            +
          </button>
        </div>
        <button
          type="button"
          disabled={soldOut || needsVariant}
          onClick={handleAdd}
          className="flex-1 rounded-lg bg-accent px-8 py-3 font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-text-soft sm:flex-none"
        >
          {soldOut
            ? "Victime de son succès"
            : needsVariant
              ? "Choisissez une option"
              : "Ajouter au panier"}
        </button>
      </div>
    </div>
  );
}
