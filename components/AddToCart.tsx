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
