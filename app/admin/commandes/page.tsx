"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/products";

// Gestion des commandes : liste alimentée par /api/checkout (création) et
// les webhooks Stripe/CinetPay (passage à « payée »). L'expédition et le
// numéro de suivi se gèrent ici — le tracking sera poussé à 17TRACK quand
// la clé sera configurée.

type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

interface Order {
  reference: string;
  createdAt: string;
  status: OrderStatus;
  demo: boolean;
  method: "card" | "momo" | "paypal";
  customer: { name: string; email: string; city: string; country: string };
  lines: { title: string; qty: number }[];
  totalEur: number;
  tracking: string | null;
}

const statusMeta: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: "En attente", className: "bg-ink-700 text-bone-300" },
  paid: { label: "Payée", className: "bg-gold-500/15 text-gold-400" },
  shipped: { label: "Expédiée", className: "bg-blood-600/15 text-blood-400" },
  delivered: { label: "Livrée", className: "bg-emerald-500/15 text-emerald-400" },
  cancelled: { label: "Annulée", className: "bg-ink-700 text-bone-300/60" },
};

const methodLabel = { card: "CB / wallet", momo: "Mobile money", paypal: "PayPal" };

export default function AdminCommandesPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/orders");
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setOrders(((await res.json()) as { orders: Order[] }).orders);
    })().catch(() => setError("Impossible de charger les commandes."));
  }, [router]);

  async function patch(reference: string, body: { status?: OrderStatus; tracking?: string }) {
    setError(null);
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, ...body }),
    });
    if (res.status === 401) {
      router.replace("/admin/login");
      return;
    }
    if (!res.ok) {
      setError("Mise à jour impossible, réessaie.");
      return;
    }
    setOrders(((await res.json()) as { orders: Order[] }).orders);
  }

  if (!orders) {
    return (
      <div className="max-w-5xl">
        <h1 className="font-display text-4xl tracking-wide">Commandes</h1>
        <p className="mt-6 text-bone-300">{error ?? "Chargement…"}</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl">
      <h1 className="font-display text-4xl tracking-wide">Commandes</h1>
      <p className="mt-2 text-sm text-bone-300">
        {orders.length} commande{orders.length > 1 ? "s" : ""}. Les paiements réels passent en
        « Payée » via les webhooks Stripe / CinetPay (à configurer dans{" "}
        <Link href="/admin/integrations" className="text-gold-400 hover:underline">
          Intégrations API
        </Link>
        ).
      </p>
      {error && <p className="mt-3 text-sm text-blood-400">{error}</p>}

      {orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-ink-700 p-10 text-center">
          <p className="font-medium">Aucune commande pour l&apos;instant</p>
          <p className="mt-2 text-sm text-bone-300">
            Elles apparaîtront ici dès le premier passage en caisse (y compris en mode démo).
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => {
            const meta = statusMeta[order.status];
            return (
              <article
                key={order.reference}
                className="rounded-2xl border border-ink-700/60 bg-ink-900 p-5"
              >
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="font-mono text-sm">{order.reference}</span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${meta.className}`}
                  >
                    {meta.label}
                  </span>
                  {order.demo && (
                    <span className="rounded-full bg-ink-700 px-3 py-1 text-xs text-bone-300">
                      Démo
                    </span>
                  )}
                  <span className="ml-auto text-sm text-bone-300">
                    {new Date(order.createdAt).toLocaleString("fr-FR", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>

                <div className="mt-3 grid gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-bone-300">Client</p>
                    <p className="mt-0.5 font-medium">{order.customer.name}</p>
                    <p className="text-bone-300">
                      {order.customer.city}, {order.customer.country}
                    </p>
                  </div>
                  <div>
                    <p className="text-bone-300">Articles</p>
                    <ul className="mt-0.5">
                      {order.lines.map((line) => (
                        <li key={line.title}>
                          {line.title} <span className="text-bone-300">× {line.qty}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-bone-300">Total · {methodLabel[order.method]}</p>
                    <p className="mt-0.5 text-lg font-semibold text-gold-400">
                      {formatPrice(order.totalEur)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-ink-700/60 pt-4 text-sm">
                  <label className="flex items-center gap-2">
                    <span className="text-bone-300">Statut</span>
                    <select
                      value={order.status}
                      onChange={(e) =>
                        void patch(order.reference, { status: e.target.value as OrderStatus })
                      }
                      className="rounded-full border border-ink-700 bg-ink-950 px-3 py-1.5 outline-none focus:border-gold-500"
                    >
                      {Object.entries(statusMeta).map(([value, m]) => (
                        <option key={value} value={value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="flex flex-1 items-center gap-2 sm:max-w-sm">
                    <input
                      type="text"
                      value={trackingDrafts[order.reference] ?? order.tracking ?? ""}
                      onChange={(e) =>
                        setTrackingDrafts((prev) => ({
                          ...prev,
                          [order.reference]: e.target.value,
                        }))
                      }
                      placeholder="N° de suivi (17TRACK)"
                      className="w-full rounded-full border border-ink-700 bg-ink-950 px-4 py-1.5 font-mono text-xs outline-none focus:border-gold-500"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void patch(order.reference, {
                          tracking: trackingDrafts[order.reference] ?? order.tracking ?? "",
                          status: order.status === "paid" ? "shipped" : undefined,
                        })
                      }
                      className="shrink-0 rounded-full border border-gold-500/50 px-4 py-1.5 text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950"
                    >
                      Enregistrer
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
