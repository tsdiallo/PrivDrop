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
      .then(async (response) => {
        if (!response.ok) return;
        const { config } = (await response.json()) as {
          config: { freeShippingThresholdEur: number };
        };
        setThreshold(config.freeShippingThresholdEur);
      })
      .catch(() => undefined);
  }, []);

  const remaining = Math.max(0, threshold - subtotalEur);
  const progress = threshold <= 0 ? 100 : Math.min(100, (subtotalEur / threshold) * 100);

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
            Paiement sécurisé — CB · Apple Pay · Google Pay · Orange Money · MTN MoMo · Wave
          </p>
        </footer>
      </aside>
    </div>
  );
}
