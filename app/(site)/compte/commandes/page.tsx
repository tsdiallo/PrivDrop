"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  formatDate,
  methodLabel,
  statusMeta,
  type CustomerOrder,
} from "@/components/account/order-meta";
import { formatPrice } from "@/lib/products";

export default function MesCommandesPage() {
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);

  useEffect(() => {
    fetch("/api/account/orders")
      .then(async (res) => {
        if (res.ok) setOrders(((await res.json()) as { orders: CustomerOrder[] }).orders);
        else setOrders([]);
      })
      .catch(() => setOrders([]));
  }, []);

  if (!orders) return <p className="text-text-muted">Chargement…</p>;

  return (
    <div>
      <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Mes commandes</h1>

      {orders.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border-strong bg-white p-10 text-center">
          <p className="font-medium">Aucune commande pour l&apos;instant</p>
          <p className="mt-2 text-sm text-text-muted">Découvrez nos produits et passez votre première commande.</p>
          <Link
            href="/produits"
            className="mt-6 inline-block rounded-lg bg-accent px-8 py-3 font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            Découvrir la boutique
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((order) => (
            <Link
              key={order.reference}
              href={`/compte/commandes/${order.reference}`}
              className="block rounded-xl border border-border bg-white p-5 transition-colors hover:border-border-strong hover:shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="font-mono text-sm">{order.reference}</span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${statusMeta[order.status].className}`}
                >
                  {statusMeta[order.status].label}
                </span>
                <span className="ml-auto text-sm text-text-muted">
                  {formatDate(order.createdAt)}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-text-muted">
                <span>
                  {order.lines.reduce((n, l) => n + l.qty, 0)} article
                  {order.lines.reduce((n, l) => n + l.qty, 0) > 1 ? "s" : ""} ·{" "}
                  {methodLabel[order.method]}
                </span>
                {order.tracking && <span>Suivi : {order.tracking}</span>}
                <span className="ml-auto font-display text-base font-bold text-accent">
                  {formatPrice(order.totalEur)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
