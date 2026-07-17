"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { statusMeta, type CustomerOrder } from "@/components/account/order-meta";
import { formatPrice } from "@/lib/products";
import { useAccount } from "@/lib/use-account";

const tiles = [
  {
    href: "/compte/commandes",
    title: "Mes commandes",
    detail: "Suivi, historique et rachat en un clic",
  },
  { href: "/compte/adresses", title: "Adresses", detail: "Carnet de livraison" },
  { href: "/compte/favoris", title: "Favoris", detail: "Votre liste d'envies" },
  { href: "/compte/parametres", title: "Paramètres", detail: "Profil et mot de passe" },
];

export default function CompteApercu() {
  const { user } = useAccount();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);

  useEffect(() => {
    fetch("/api/account/orders")
      .then(async (res) => {
        if (res.ok) setOrders(((await res.json()) as { orders: CustomerOrder[] }).orders);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div>
      <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
        {user ? `Bonjour, ${user.name.split(" ")[0]}.` : "Mon compte"}
      </h1>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {tiles.map((tile) => (
          <Link
            key={tile.href}
            href={tile.href}
            className="rounded-xl border border-border bg-white p-5 transition-colors hover:border-border-strong hover:shadow-sm"
          >
            <p className="font-medium">{tile.title}</p>
            <p className="mt-1 text-sm text-text-muted">{tile.detail}</p>
          </Link>
        ))}
      </div>

      {orders.length > 0 && (
        <section className="mt-10">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl font-bold tracking-tight">Dernières commandes</h2>
            <Link href="/compte/commandes" className="text-sm font-medium text-accent hover:underline">
              Tout voir
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-white">
            {orders.slice(0, 3).map((order) => (
              <li key={order.reference}>
                <Link
                  href={`/compte/commandes/${order.reference}`}
                  className="flex flex-wrap items-center gap-3 p-4 transition-colors hover:bg-surface-subtle"
                >
                  <span className="font-mono text-sm">{order.reference}</span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${statusMeta[order.status].className}`}
                  >
                    {statusMeta[order.status].label}
                  </span>
                  <span className="ml-auto font-display font-bold text-accent">
                    {formatPrice(order.totalEur)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
