"use client";

import { useState } from "react";
import { useCart } from "@/lib/cart";
import type { Product } from "@/lib/products";

export default function AddToCart({ product }: { product: Product }) {
  const { add, setQty, lines, open } = useCart();
  const [qty, setLocalQty] = useState(1);
  const soldOut = product.badge === "soldout";

  const handleAdd = () => {
    const existing = lines.find((l) => l.productId === product.id)?.qty ?? 0;
    setQty(product.id, existing + qty);
    open();
  };

  return (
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
        disabled={soldOut}
        onClick={handleAdd}
        className="flex-1 rounded-full bg-blood-600 px-8 py-3 font-medium transition-all hover:scale-[1.02] hover:bg-blood-500 disabled:cursor-not-allowed disabled:bg-ink-700 disabled:text-bone-300 sm:flex-none"
      >
        {soldOut ? "Victime de son succès" : "Ajouter au panier"}
      </button>
    </div>
  );
}
