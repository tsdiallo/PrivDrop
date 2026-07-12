"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getOrder, type Order } from "@/lib/orders";
import { formatPrice } from "@/lib/products";

// Page de retour après paiement. En production, le statut affiché ici doit
// être confirmé par le webhook du prestataire — le retour navigateur ne
// prouve pas l'encaissement.

const steps = [
  { title: "Confirmation par e-mail", detail: "Récapitulatif envoyé dans les minutes qui viennent." },
  { title: "Préparation & expédition", detail: "Commande transmise au fournisseur sous 24 h ouvrées." },
  { title: "Suivi de livraison", detail: "Numéro de tracking communiqué dès la prise en charge (10–20 j selon la région)." },
];

function Confirmation() {
  const params = useSearchParams();
  const reference = params.get("ref");
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    // Lecture localStorage après montage pour éviter un mismatch SSR.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (reference) setOrder(getOrder(reference) ?? null);
  }, [reference]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <p className="text-sm uppercase tracking-[0.3em] text-gold-400">Commande confirmée</p>
      <h1 className="mt-3 font-display text-5xl tracking-wide sm:text-6xl">
        Merci, la légende est en marche.
      </h1>
      {reference && (
        <p className="mt-4 text-bone-300">
          Référence : <span className="font-mono text-bone-100">{reference}</span>
        </p>
      )}

      {order && (
        <div className="mt-10 rounded-2xl border border-ink-700/60 bg-ink-900">
          <ul className="divide-y divide-ink-700/60">
            {order.lines.map((line) => (
              <li key={line.title} className="flex items-center gap-4 p-4">
                <div
                  className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-ink-700/60"
                  style={{
                    background: `radial-gradient(circle at 50% 35%, ${line.artFrom}, ${line.artTo} 75%)`,
                  }}
                >
                  <span aria-hidden className="font-display text-xl text-bone-100/80">
                    {line.glyph}
                  </span>
                </div>
                <span className="flex-1">
                  {line.title} <span className="text-bone-300">× {line.qty}</span>
                </span>
                <span className="text-gold-400">{formatPrice(line.priceEur * line.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-ink-700/60 p-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-bone-300">Livraison</dt>
              <dd>{order.shippingEur === 0 ? "Offerte" : formatPrice(order.shippingEur)}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold">
              <dt>Total payé</dt>
              <dd className="text-gold-400">{formatPrice(order.totalEur)}</dd>
            </div>
          </dl>
        </div>
      )}

      <ol className="mt-10 space-y-4">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold-500/50 font-display text-gold-400">
              {i + 1}
            </span>
            <div>
              <p className="font-medium">{step.title}</p>
              <p className="text-sm text-bone-300">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-12 flex flex-wrap gap-4">
        <Link
          href="/produits"
          className="inline-block rounded-full bg-blood-600 px-8 py-3 font-medium transition-colors hover:bg-blood-500"
        >
          Continuer les emplettes
        </Link>
        {reference && (
          <Link
            href={`/compte/commandes/${encodeURIComponent(reference)}`}
            className="inline-block rounded-full border border-gold-500/50 px-8 py-3 font-medium text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950"
          >
            Suivre dans mon compte
          </Link>
        )}
      </div>
    </div>
  );
}

export default function ConfirmationPage() {
  return (
    <Suspense>
      <Confirmation />
    </Suspense>
  );
}
