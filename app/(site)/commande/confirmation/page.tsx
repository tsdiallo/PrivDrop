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
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">Commande confirmée</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        Merci pour votre commande.
      </h1>
      {reference && (
        <p className="mt-4 text-text-muted">
          Référence : <span className="font-mono font-medium text-text">{reference}</span>
        </p>
      )}

      {order && (
        <div className="mt-10 rounded-xl border border-border bg-white">
          <ul className="divide-y divide-border">
            {order.lines.map((line) => (
              <li key={line.title} className="flex items-center gap-4 p-4">
                <div
                  className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle"
                  style={{
                    background: "linear-gradient(145deg, #eeece7, #ffffff)",
                  }}
                >
                  <span aria-hidden className="font-display text-[9px] font-bold uppercase text-text-soft">
                    PrivDrop
                  </span>
                </div>
                <span className="flex-1">
                  {line.title} <span className="text-text-muted">× {line.qty}</span>
                </span>
                <span className="font-semibold text-accent">{formatPrice(line.priceEur * line.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-border p-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-text-muted">Livraison</dt>
              <dd>{order.shippingEur === 0 ? "Offerte" : formatPrice(order.shippingEur)}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold">
              <dt>Total payé</dt>
              <dd className="font-display font-bold text-accent">{formatPrice(order.totalEur)}</dd>
            </div>
          </dl>
        </div>
      )}

      <ol className="mt-10 space-y-4">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-accent font-display text-accent">
              {i + 1}
            </span>
            <div>
              <p className="font-medium">{step.title}</p>
              <p className="text-sm text-text-muted">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-12 flex flex-wrap gap-4">
        <Link
          href="/produits"
          className="inline-block rounded-lg bg-accent px-8 py-3 font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          Continuer les emplettes
        </Link>
        {reference && (
          <Link
            href={`/compte/commandes/${encodeURIComponent(reference)}`}
            className="inline-block rounded-lg border border-accent px-8 py-3 font-semibold text-accent transition-colors hover:bg-accent-soft"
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
