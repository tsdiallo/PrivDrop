"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useCart } from "@/lib/cart";
import { getOrder, settleCheckout, type Order } from "@/lib/orders";
import type { OrderStatus } from "@/lib/orders-server";
import { formatPrice } from "@/lib/products";

// Page de retour après paiement. Le navigateur n'est jamais la source de
// vérité : le statut affiché est relu côté serveur, donc confirmé par le
// webhook du prestataire pour les paiements réels.

const steps = [
  {
    title: "Confirmation par e-mail",
    detail: "Récapitulatif envoyé après validation du paiement.",
  },
  {
    title: "Préparation & expédition",
    detail: "Commande transmise au fournisseur sous 24 h ouvrées.",
  },
  {
    title: "Suivi de livraison",
    detail: "Numéro de tracking communiqué dès la prise en charge (10–20 j selon la région).",
  },
];

const settledStatuses = new Set<OrderStatus>(["paid", "shipped", "delivered"]);
type DisplayStatus = OrderStatus | "loading" | "unknown";

const statusCopy: Record<
  DisplayStatus,
  { eyebrow: string; title: string; detail: string; className: string }
> = {
  loading: {
    eyebrow: "Vérification en cours",
    title: "Nous vérifions ton paiement.",
    detail: "La confirmation du prestataire peut prendre quelques secondes.",
    className: "text-gold-400",
  },
  pending: {
    eyebrow: "Paiement en attente",
    title: "Le paiement n'est pas encore confirmé.",
    detail: "Ne relance pas immédiatement la commande : le webhook peut encore arriver.",
    className: "text-gold-400",
  },
  paid: {
    eyebrow: "Commande confirmée",
    title: "Merci, la légende est en marche.",
    detail: "Ton paiement est confirmé et la commande part en préparation.",
    className: "text-emerald-400",
  },
  shipped: {
    eyebrow: "Commande expédiée",
    title: "Ta commande est en route.",
    detail: "Le suivi détaillé est disponible depuis ton compte.",
    className: "text-emerald-400",
  },
  delivered: {
    eyebrow: "Commande livrée",
    title: "Mission accomplie.",
    detail: "La commande est indiquée comme livrée.",
    className: "text-emerald-400",
  },
  cancelled: {
    eyebrow: "Paiement annulé",
    title: "La commande n'a pas été encaissée.",
    detail: "Ton panier est conservé : tu peux corriger les informations et réessayer.",
    className: "text-blood-400",
  },
  unknown: {
    eyebrow: "Statut indisponible",
    title: "Impossible de vérifier cette commande.",
    detail: "Reconnecte-toi au compte utilisé ou vérifie la référence reçue par e-mail.",
    className: "text-blood-400",
  },
};

function Confirmation() {
  const params = useSearchParams();
  const reference = params.get("ref");
  const { clear } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [status, setStatus] = useState<DisplayStatus>("loading");

  useEffect(() => {
    if (!reference) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus("unknown");
      return;
    }

    const cachedOrder = getOrder(reference) ?? null;
    // Lecture localStorage après montage pour éviter un mismatch SSR.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrder(cachedOrder);

    let stopped = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function refreshStatus() {
      attempts += 1;
      try {
        const response = await fetch("/api/orders/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reference,
            ...(cachedOrder?.customer.email ? { email: cachedOrder.customer.email } : {}),
          }),
        });
        if (stopped) return;
        if (!response.ok) {
          setStatus(attempts >= 3 ? "unknown" : "loading");
        } else {
          const data = (await response.json()) as { status: OrderStatus };
          setStatus(data.status);
          if (data.status !== "pending") return;
        }
      } catch {
        if (stopped) return;
        setStatus(attempts >= 3 ? "unknown" : "loading");
      }

      if (!stopped && attempts < 20) {
        timer = setTimeout(() => void refreshStatus(), 1500);
      }
    }

    void refreshStatus();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [reference]);

  useEffect(() => {
    if (reference && settledStatuses.has(status as OrderStatus)) {
      settleCheckout(reference);
      clear(true);
    }
  }, [reference, status, clear]);

  const copy = statusCopy[status];
  const isSettled = settledStatuses.has(status as OrderStatus);

  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <p className={`text-sm uppercase tracking-[0.3em] ${copy.className}`}>{copy.eyebrow}</p>
      <h1 className="mt-3 font-display text-5xl tracking-wide sm:text-6xl">{copy.title}</h1>
      <p className="mt-4 text-bone-300">{copy.detail}</p>
      {reference && (
        <p className="mt-3 text-bone-300">
          Référence : <span className="font-mono text-bone-100">{reference}</span>
        </p>
      )}

      {order && (
        <div className="mt-10 rounded-2xl border border-ink-700/60 bg-ink-900">
          <ul className="divide-y divide-ink-700/60">
            {order.lines.map((line, index) => (
              <li key={`${line.title}:${index}`} className="flex items-center gap-4 p-4">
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
              <dt>{isSettled ? "Total payé" : "Total de la commande"}</dt>
              <dd className="text-gold-400">{formatPrice(order.totalEur)}</dd>
            </div>
          </dl>
        </div>
      )}

      {isSettled && (
        <ol className="mt-10 space-y-4">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold-500/50 font-display text-gold-400">
                {index + 1}
              </span>
              <div>
                <p className="font-medium">{step.title}</p>
                <p className="text-sm text-bone-300">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-12 flex flex-wrap gap-4">
        {status === "cancelled" || status === "unknown" ? (
          <Link
            href="/commande"
            className="inline-block rounded-full bg-blood-600 px-8 py-3 font-medium transition-colors hover:bg-blood-500"
          >
            Revenir au paiement
          </Link>
        ) : (
          <Link
            href="/produits"
            className="inline-block rounded-full bg-blood-600 px-8 py-3 font-medium transition-colors hover:bg-blood-500"
          >
            Continuer les emplettes
          </Link>
        )}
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
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">Vérification…</div>}>
      <Confirmation />
    </Suspense>
  );
}
