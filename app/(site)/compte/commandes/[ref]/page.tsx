"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  formatDate,
  methodLabel,
  statusMeta,
  type CustomerOrder,
} from "@/components/account/order-meta";
import { useCart } from "@/lib/cart";
import { formatPrice, type Product } from "@/lib/products";

// Détail d'une commande : timeline d'avancement, suivi colis, adresse de
// livraison et rachat en un clic.

const timeline = [
  { status: "pending", label: "Commande passée" },
  { status: "paid", label: "Paiement confirmé" },
  { status: "shipped", label: "Expédiée" },
  { status: "delivered", label: "Livrée" },
] as const;

const progressIndex: Record<CustomerOrder["status"], number> = {
  pending: 0,
  paid: 1,
  shipped: 2,
  delivered: 3,
  cancelled: -1,
};

export default function DetailCommandePage() {
  const { ref } = useParams<{ ref: string }>();
  const router = useRouter();
  const { setQty, open } = useCart();
  const [order, setOrder] = useState<CustomerOrder | null | undefined>(undefined);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    fetch("/api/account/orders")
      .then(async (res) => {
        if (!res.ok) {
          setOrder(null);
          return;
        }
        const { orders } = (await res.json()) as { orders: CustomerOrder[] };
        const found = orders.find((o) => o.reference === ref) ?? null;
        setOrder(found);
        if (found) {
          const ids = [...new Set(found.lines.map((l) => l.productId))].join(",");
          const pres = await fetch(`/api/products?ids=${ids}`);
          if (pres.ok) {
            setProducts(((await pres.json()) as { products: Product[] }).products);
          }
        }
      })
      .catch(() => setOrder(null));
  }, [ref]);

  if (order === undefined) return <p className="text-bone-300">Chargement…</p>;
  if (order === null) {
    return (
      <div>
        <h1 className="font-display text-4xl tracking-wide">Commande introuvable</h1>
        <Link
          href="/compte/commandes"
          className="mt-6 inline-block text-gold-400 hover:underline"
        >
          ← Retour à mes commandes
        </Link>
      </div>
    );
  }

  const progress = progressIndex[order.status];

  function reorder() {
    let added = 0;
    for (const line of order!.lines) {
      const product = products.find((p) => p.id === line.productId);
      if (!product || product.badge === "soldout") continue;
      const variantId =
        line.variantId && product.variants.some((v) => v.id === line.variantId)
          ? line.variantId
          : null;
      if (product.variants.length > 0 && !variantId) continue;
      setQty(product.id, variantId, line.qty);
      added += 1;
    }
    if (added > 0) open();
    else router.push("/produits");
  }

  return (
    <div>
      <Link href="/compte/commandes" className="text-sm text-bone-300 hover:text-bone-100">
        ← Mes commandes
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl tracking-wide sm:text-4xl">{order.reference}</h1>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusMeta[order.status].className}`}
        >
          {statusMeta[order.status].label}
        </span>
      </div>
      <p className="mt-1 text-sm text-bone-300">
        Passée le {formatDate(order.createdAt)} · {methodLabel[order.method]}
      </p>

      {order.status !== "cancelled" && (
        <ol className="mt-8 grid grid-cols-2 gap-y-6 sm:grid-cols-4">
          {timeline.map((step, i) => {
            const reached = i <= progress;
            return (
              <li key={step.status} className="relative pl-4 sm:pl-0 sm:text-center">
                <span
                  aria-hidden
                  className={`absolute left-0 top-1.5 h-full w-px sm:left-0 sm:top-2 sm:h-px sm:w-full ${
                    i < timeline.length - 1
                      ? i < progress
                        ? "bg-gold-500"
                        : "bg-ink-700"
                      : "bg-transparent"
                  } sm:translate-x-1/2`}
                />
                <span
                  aria-hidden
                  className={`absolute -left-1 top-1 size-2.5 rounded-full sm:left-1/2 sm:-translate-x-1/2 ${
                    reached ? "bg-gold-500" : "bg-ink-700"
                  }`}
                />
                <p className={`sm:mt-5 ${reached ? "" : "text-bone-300/60"}`}>{step.label}</p>
              </li>
            );
          })}
        </ol>
      )}

      {order.tracking && (
        <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-gold-500/30 bg-ink-900 p-4 text-sm">
          <span className="text-bone-300">N° de suivi :</span>
          <span className="font-mono">{order.tracking}</span>
          <a
            href={`https://t.17track.net/fr#nums=${encodeURIComponent(order.tracking)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto rounded-full border border-gold-500/50 px-4 py-1.5 text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950"
          >
            Suivre mon colis ↗
          </a>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <ul className="divide-y divide-ink-700/60 rounded-2xl border border-ink-700/60 bg-ink-900">
          {order.lines.map((line) => {
            const product = products.find((p) => p.id === line.productId);
            return (
              <li
                key={`${line.productId}:${line.variantId ?? ""}`}
                className="flex items-center gap-4 p-4"
              >
                {product && (
                  <div
                    className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-ink-700/60"
                    style={{
                      background: `radial-gradient(circle at 50% 35%, ${product.art.from}, ${product.art.to} 75%)`,
                    }}
                  >
                    <span aria-hidden className="font-display text-xl text-bone-100/80">
                      {product.art.glyph}
                    </span>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {product ? (
                    <Link
                      href={`/produits/${product.slug}`}
                      className="font-medium hover:text-gold-400"
                    >
                      {line.title}
                    </Link>
                  ) : (
                    <span className="font-medium">{line.title}</span>
                  )}
                  <p className="text-sm text-bone-300">
                    {line.variantTitle && <>{line.variantTitle} · </>}Quantité : {line.qty}
                  </p>
                  {product && (order.status === "paid" || order.status === "shipped" || order.status === "delivered") && (
                    <Link
                      href={`/produits/${product.slug}#avis`}
                      className="text-sm text-gold-400 hover:underline"
                    >
                      Laisser un avis
                    </Link>
                  )}
                </div>
                <span className="font-semibold text-gold-400">
                  {formatPrice(line.priceEur * line.qty)}
                </span>
              </li>
            );
          })}
        </ul>

        <aside className="h-fit space-y-6 rounded-2xl border border-ink-700/60 bg-ink-900 p-5 text-sm">
          <div>
            <h2 className="font-semibold uppercase tracking-wider text-bone-300">Livraison</h2>
            <p className="mt-2">{order.customer.name}</p>
            <p className="text-bone-300">
              {order.customer.address}
              <br />
              {order.customer.city}, {order.customer.country}
            </p>
          </div>
          <dl className="space-y-2 border-t border-ink-700/60 pt-4">
            <div className="flex justify-between">
              <dt className="text-bone-300">Sous-total</dt>
              <dd>{formatPrice(order.subtotalEur)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-bone-300">Livraison</dt>
              <dd>{order.shippingEur === 0 ? "Offerte" : formatPrice(order.shippingEur)}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold">
              <dt>Total</dt>
              <dd className="text-gold-400">{formatPrice(order.totalEur)}</dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={reorder}
            className="w-full rounded-full bg-blood-600 py-2.5 font-medium transition-colors hover:bg-blood-500"
          >
            Racheter ces articles
          </button>
        </aside>
      </div>
    </div>
  );
}
