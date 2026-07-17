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
        className={`absolute inset-0 bg-text/45 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-border bg-white transition-transform duration-300 ${isOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        <header className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-display text-xl font-bold tracking-tight">Votre panier</h2>
          <button
            type="button"
            onClick={close}
            className="rounded-lg border border-border px-3 py-1 text-sm text-text-muted transition-colors hover:border-border-strong hover:text-text"
          >
            Fermer ✕
          </button>
        </header>

        <div className="border-b border-border px-6 py-3">
          <p className="text-xs text-text-muted">
            {remaining > 0 ? (
              <>
                Plus que <span className="font-semibold text-accent">{formatPrice(remaining)}</span>{" "}
                pour la livraison offerte
              </>
            ) : (
              <span className="font-semibold text-accent">Livraison offerte débloquée</span>
            )}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {lines.length === 0 ? (
            <p className="py-12 text-center text-sm text-text-muted">
              Votre panier est vide.
            </p>
          ) : (
            <ul className="space-y-4">
              {lines.map(({ product, variant, variantId, qty, unitPriceEur }) => (
                <li key={`${product.id}:${variantId ?? ""}`} className="flex gap-4">
                  <div
                    className="flex size-20 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-subtle"
                    style={{
                      background: "linear-gradient(145deg, #eeece7, #ffffff)",
                    }}
                  >
                    <span aria-hidden className="font-display text-xs font-bold uppercase tracking-wider text-text-soft">
                      PrivDrop
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col">
                    <p className="text-sm font-medium">{product.title}</p>
                    {variant && <p className="text-xs text-text-muted">{variant.title}</p>}
                    <p className="mt-0.5 text-sm font-semibold text-accent">{formatPrice(unitPriceEur)}</p>
                    <div className="mt-auto flex items-center gap-3 text-sm">
                      <div className="flex items-center rounded-lg border border-border">
                        <button
                          type="button"
                          aria-label="Retirer un exemplaire"
                          onClick={() => setQty(product.id, variantId, qty - 1)}
                          className="px-3 py-1 text-text-muted hover:text-text"
                        >
                          −
                        </button>
                        <span className="min-w-6 text-center">{qty}</span>
                        <button
                          type="button"
                          aria-label="Ajouter un exemplaire"
                          onClick={() => setQty(product.id, variantId, qty + 1)}
                          className="px-3 py-1 text-text-muted hover:text-text"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(product.id, variantId)}
                        className="text-xs text-text-muted underline-offset-2 hover:text-accent hover:underline"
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

        <footer className="border-t border-border px-6 py-5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-muted">Sous-total</span>
            <span className="font-display text-lg font-bold text-accent">{formatPrice(subtotalEur)}</span>
          </div>
          <Link
            href="/commande"
            onClick={close}
            aria-disabled={lines.length === 0}
            className={`mt-4 block rounded-full py-3 text-center font-medium transition-colors ${
              lines.length === 0
                ? "pointer-events-none bg-surface-subtle text-text-soft"
                : "bg-accent text-white hover:bg-accent-hover"
            }`}
          >
            Passer commande
          </Link>
          <p className="mt-3 text-center text-[11px] text-text-muted">
            Paiement sécurisé — CB · Apple Pay · PayPal · Orange Money · MTN MoMo · Wave
          </p>
        </footer>
      </aside>
    </div>
  );
}
