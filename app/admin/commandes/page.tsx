"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/products";

// Gestion des commandes : recherche, filtre par statut, export CSV, notes
// internes, gestion des retours. Les paiements réels passent en « payée »
// via les webhooks Stripe/CinetPay ; l'expédition envoie l'e-mail de suivi.

type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";
type ReturnStatus = "requested" | "approved" | "refused" | "refunded";

interface Order {
  reference: string;
  createdAt: string;
  status: OrderStatus;
  demo: boolean;
  method: "card" | "momo" | "paypal";
  customer: { name: string; email: string; city: string; country: string };
  lines: { title: string; variantTitle: string | null; qty: number }[];
  totalEur: number;
  tracking: string | null;
  internalNotes: string;
  returnRequest: {
    id: string;
    status: ReturnStatus;
    reason: string;
    adminNotes: string;
  } | null;
}

const statusMeta: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: "En attente", className: "bg-ink-700 text-bone-300" },
  paid: { label: "Payée", className: "bg-gold-500/15 text-gold-400" },
  shipped: { label: "Expédiée", className: "bg-blood-600/15 text-blood-400" },
  delivered: { label: "Livrée", className: "bg-emerald-500/15 text-emerald-400" },
  cancelled: { label: "Annulée", className: "bg-ink-700 text-bone-300/60" },
};

const returnMeta: Record<ReturnStatus, { label: string; className: string }> = {
  requested: { label: "Retour demandé", className: "bg-gold-500/15 text-gold-400" },
  approved: { label: "Retour approuvé", className: "bg-blood-600/15 text-blood-400" },
  refused: { label: "Retour refusé", className: "bg-ink-700 text-bone-300/60" },
  refunded: { label: "Remboursée", className: "bg-emerald-500/15 text-emerald-400" },
};

const methodLabel = { card: "CB / wallet", momo: "Mobile money", paypal: "PayPal" };

function toCsv(orders: Order[]): string {
  const header = [
    "reference",
    "date",
    "statut",
    "client",
    "email",
    "ville",
    "pays",
    "articles",
    "total_eur",
    "paiement",
    "suivi",
    "retour",
  ];
  const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
  const rows = orders.map((o) =>
    [
      o.reference,
      new Date(o.createdAt).toISOString(),
      o.status,
      o.customer.name,
      o.customer.email,
      o.customer.city,
      o.customer.country,
      o.lines
        .map((l) => `${l.title}${l.variantTitle ? ` (${l.variantTitle})` : ""} x${l.qty}`)
        .join(" | "),
      String(o.totalEur),
      o.method,
      o.tracking ?? "",
      o.returnRequest?.status ?? "",
    ]
      .map(esc)
      .join(";"),
  );
  return [header.join(";"), ...rows].join("\n");
}

export default function AdminCommandesPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"tous" | OrderStatus | "retours">("tous");
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/admin/orders")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setOrders(((await res.json()) as { orders: Order[] }).orders);
      })
      .catch(() => setError("Impossible de charger les commandes."));
  }, [router]);

  async function patchOrder(
    reference: string,
    body: { status?: OrderStatus; tracking?: string; internalNotes?: string },
  ) {
    setError(null);
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, ...body }),
    });
    if (!res.ok) {
      setError("Mise à jour impossible, réessaie.");
      return;
    }
    setOrders(((await res.json()) as { orders: Order[] }).orders);
  }

  async function patchReturn(id: string, status: ReturnStatus) {
    setError(null);
    const res = await fetch("/api/admin/returns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) {
      setError("Mise à jour du retour impossible.");
      return;
    }
    setOrders(((await res.json()) as { orders: Order[] }).orders);
  }

  function exportCsv() {
    if (!orders) return;
    const blob = new Blob(["﻿" + toCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `commandes-privdrop-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!orders) {
    return (
      <div className="max-w-5xl">
        <h1 className="font-display text-4xl tracking-wide">Commandes</h1>
        <p className="mt-6 text-bone-300">{error ?? "Chargement…"}</p>
      </div>
    );
  }

  const filtered = orders.filter((o) => {
    if (statusFilter === "retours") {
      if (!o.returnRequest || o.returnRequest.status === "refused") return false;
    } else if (statusFilter !== "tous" && o.status !== statusFilter) {
      return false;
    }
    const hay =
      `${o.reference} ${o.customer.name} ${o.customer.email} ${o.customer.city} ${o.tracking ?? ""}`.toLowerCase();
    return hay.includes(query.toLowerCase());
  });

  const openReturns = orders.filter(
    (o) => o.returnRequest && ["requested", "approved"].includes(o.returnRequest.status),
  ).length;

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl tracking-wide">Commandes</h1>
        <button
          type="button"
          onClick={exportCsv}
          className="rounded-full border border-gold-500/50 px-6 py-2.5 text-sm text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950"
        >
          ⬇ Export CSV ({filtered.length})
        </button>
      </div>
      <p className="mt-2 text-sm text-bone-300">
        {orders.length} commande{orders.length > 1 ? "s" : ""}
        {openReturns > 0 && (
          <span className="ml-2 rounded-full bg-gold-500/15 px-2.5 py-0.5 text-xs font-semibold text-gold-400">
            {openReturns} retour{openReturns > 1 ? "s" : ""} à traiter
          </span>
        )}{" "}
        — webhooks de paiement à configurer dans{" "}
        <Link href="/admin/integrations" className="text-gold-400 hover:underline">
          Intégrations API
        </Link>
        .
      </p>
      {error && <p className="mt-3 text-sm text-blood-400">{error}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Réf., client, e-mail, ville, suivi…"
          className="w-full max-w-xs rounded-full border border-ink-700 bg-ink-950 px-5 py-2 text-sm outline-none transition-colors focus:border-gold-500"
        />
        {(
          [
            ["tous", "Toutes"],
            ["pending", "En attente"],
            ["paid", "Payées"],
            ["shipped", "Expédiées"],
            ["delivered", "Livrées"],
            ["cancelled", "Annulées"],
            ["retours", "Retours"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setStatusFilter(value)}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              statusFilter === value
                ? "border-gold-500/60 bg-gold-500/10 text-gold-400"
                : "border-ink-700 text-bone-300 hover:text-bone-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-ink-700 p-10 text-center">
          <p className="font-medium">Aucune commande ne correspond</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filtered.map((order) => {
            const meta = statusMeta[order.status];
            const ret = order.returnRequest;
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
                  {ret && (
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${returnMeta[ret.status].className}`}
                    >
                      {returnMeta[ret.status].label}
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
                      {order.lines.map((line, i) => (
                        <li key={i}>
                          {line.title}
                          {line.variantTitle && (
                            <span className="text-bone-300"> — {line.variantTitle}</span>
                          )}{" "}
                          <span className="text-bone-300">× {line.qty}</span>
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

                {ret && (
                  <div className="mt-4 rounded-xl border border-gold-500/30 bg-ink-950 p-4 text-sm">
                    <p className="font-medium">Demande de retour</p>
                    <p className="mt-1 text-bone-300">{ret.reason}</p>
                    {ret.status === "requested" && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void patchReturn(ret.id, "approved")}
                          className="rounded-full border border-gold-500/50 px-4 py-1.5 text-xs text-gold-400 hover:bg-gold-500 hover:text-ink-950"
                        >
                          Approuver le retour
                        </button>
                        <button
                          type="button"
                          onClick={() => void patchReturn(ret.id, "refused")}
                          className="rounded-full border border-ink-700 px-4 py-1.5 text-xs text-bone-300 hover:border-blood-500 hover:text-blood-400"
                        >
                          Refuser
                        </button>
                      </div>
                    )}
                    {ret.status === "approved" && (
                      <button
                        type="button"
                        onClick={() => void patchReturn(ret.id, "refunded")}
                        className="mt-3 rounded-full bg-blood-600 px-4 py-1.5 text-xs font-medium hover:bg-blood-500"
                      >
                        Marquer remboursée (après réception du colis)
                      </button>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-ink-700/60 pt-4 text-sm">
                  <label className="flex items-center gap-2">
                    <span className="text-bone-300">Statut</span>
                    <select
                      value={order.status}
                      onChange={(e) =>
                        void patchOrder(order.reference, {
                          status: e.target.value as OrderStatus,
                        })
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
                        void patchOrder(order.reference, {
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

                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="text"
                    value={noteDrafts[order.reference] ?? order.internalNotes}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({
                        ...prev,
                        [order.reference]: e.target.value,
                      }))
                    }
                    placeholder="Notes internes (jamais visibles du client)…"
                    className="w-full rounded-full border border-ink-700/60 bg-ink-950 px-4 py-1.5 text-xs outline-none focus:border-gold-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void patchOrder(order.reference, {
                        internalNotes: noteDrafts[order.reference] ?? order.internalNotes,
                      })
                    }
                    className="shrink-0 text-xs text-gold-400 hover:underline"
                  >
                    Sauver la note
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
