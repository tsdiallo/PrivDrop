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

  if (!orders) return <p className="text-bone-300">Chargement…</p>;

  return (
    <div>
      <h1 className="font-display text-4xl tracking-wide sm:text-5xl">Mes commandes</h1>

      {orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-ink-700 p-10 text-center">
          <p className="font-medium">Aucune commande pour l&apos;instant</p>
          <p className="mt-2 text-sm text-bone-300">Ton arsenal t&apos;attend.</p>
          <Link
            href="/produits"
            className="mt-6 inline-block rounded-full bg-blood-600 px-8 py-3 font-medium transition-colors hover:bg-blood-500"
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
              className="block rounded-2xl border border-ink-700/60 bg-ink-900 p-5 transition-colors hover:border-gold-500/40"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="font-mono text-sm">{order.reference}</span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${statusMeta[order.status].className}`}
                >
                  {statusMeta[order.status].label}
                </span>
                <span className="ml-auto text-sm text-bone-300">
                  {formatDate(order.createdAt)}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-bone-300">
                <span>
                  {order.lines.reduce((n, l) => n + l.qty, 0)} article
                  {order.lines.reduce((n, l) => n + l.qty, 0) > 1 ? "s" : ""} ·{" "}
                  {methodLabel[order.method]}
                </span>
                {order.tracking && <span>Suivi : {order.tracking}</span>}
                <span className="ml-auto text-base font-semibold text-gold-400">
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
