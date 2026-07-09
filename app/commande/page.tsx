"use client";

import Link from "next/link";
import { useState } from "react";
import { FREE_SHIPPING_THRESHOLD_EUR, SHIPPING_EUR, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/products";

// Récapitulatif de commande. Les moyens de paiement sont présentés mais
// inactifs : l'étape suivante branche Stripe (CB, Apple Pay) et
// CinetPay/PayDunya (Orange Money, MTN MoMo, Wave) sur ce même écran.

const paymentMethods = [
  { id: "card", label: "Carte bancaire · Apple Pay · Google Pay", via: "via Stripe" },
  { id: "momo", label: "Orange Money · MTN MoMo · Wave", via: "via CinetPay" },
  { id: "paypal", label: "PayPal", via: "" },
];

export default function CommandePage() {
  const { lines, subtotalEur } = useCart();
  const [method, setMethod] = useState("card");

  const shipping = subtotalEur >= FREE_SHIPPING_THRESHOLD_EUR ? 0 : SHIPPING_EUR;
  const total = subtotalEur + shipping;

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-5xl tracking-wide">Panier vide</h1>
        <p className="mt-4 text-bone-300">Ta commande attend encore ses reliques.</p>
        <Link
          href="/produits"
          className="mt-8 inline-block rounded-full bg-blood-600 px-8 py-3 font-medium transition-colors hover:bg-blood-500"
        >
          Retour à la boutique
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-5xl tracking-wide sm:text-6xl">Commande</h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_24rem]">
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-bone-300">
            Récapitulatif
          </h2>
          <ul className="mt-4 divide-y divide-ink-700/60 rounded-2xl border border-ink-700/60 bg-ink-900">
            {lines.map(({ product, qty }) => (
              <li key={product.id} className="flex items-center gap-4 p-4">
                <div
                  className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-ink-700/60"
                  style={{
                    background: `radial-gradient(circle at 50% 35%, ${product.art.from}, ${product.art.to} 75%)`,
                  }}
                >
                  <span aria-hidden className="font-display text-2xl text-bone-100/80">
                    {product.art.glyph}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="font-medium">{product.title}</p>
                  <p className="text-sm text-bone-300">Quantité : {qty}</p>
                </div>
                <span className="font-semibold text-gold-400">
                  {formatPrice(product.priceEur * qty)}
                </span>
              </li>
            ))}
          </ul>

          <h2 className="mt-10 text-sm font-semibold uppercase tracking-wider text-bone-300">
            Moyen de paiement
          </h2>
          <div className="mt-4 space-y-3">
            {paymentMethods.map((pm) => (
              <label
                key={pm.id}
                className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-colors ${
                  method === pm.id
                    ? "border-gold-500/60 bg-ink-900"
                    : "border-ink-700/60 bg-ink-900/50 hover:border-ink-700"
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value={pm.id}
                  checked={method === pm.id}
                  onChange={() => setMethod(pm.id)}
                  className="accent-[#c8102e]"
                />
                <span className="flex-1">
                  {pm.label}
                  {pm.via && <span className="ml-2 text-xs text-bone-300">{pm.via}</span>}
                </span>
              </label>
            ))}
          </div>
        </section>

        <aside className="h-fit rounded-2xl border border-ink-700/60 bg-ink-900 p-6">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-bone-300">Sous-total</dt>
              <dd>{formatPrice(subtotalEur)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-bone-300">Livraison</dt>
              <dd>{shipping === 0 ? "Offerte" : formatPrice(shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-ink-700/60 pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd className="text-gold-400">{formatPrice(total)}</dd>
            </div>
          </dl>
          <button
            type="button"
            disabled
            title="Le paiement sera activé à l'intégration Stripe / CinetPay"
            className="mt-6 w-full cursor-not-allowed rounded-full bg-ink-700 py-3 font-medium text-bone-300"
          >
            Payer {formatPrice(total)}
          </button>
          <p className="mt-3 text-center text-[11px] text-bone-300">
            Paiement bientôt disponible — intégration Stripe &amp; CinetPay en cours.
          </p>
        </aside>
      </div>
    </div>
  );
}
