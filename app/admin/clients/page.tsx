"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/products";

// Clients : liste triée par total dépensé, recherche, segmentation simple.

interface Customer {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  city: string | null;
  country: string | null;
  orderCount: number;
  totalSpentEur: number;
  reviewCount: number;
  wishlistCount: number;
}

type Segment = "tous" | "acheteurs" | "vip" | "inactifs";

const segments: { id: Segment; label: string }[] = [
  { id: "tous", label: "Tous" },
  { id: "acheteurs", label: "Acheteurs" },
  { id: "vip", label: "VIP (≥ 100 €)" },
  { id: "inactifs", label: "Sans commande" },
];

export default function AdminClientsPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState<Segment>("tous");

  useEffect(() => {
    fetch("/api/admin/customers")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setCustomers(((await res.json()) as { customers: Customer[] }).customers);
      })
      .catch(() => setCustomers([]));
  }, [router]);

  if (!customers) return <p className="text-bone-300">Chargement…</p>;

  const filtered = customers.filter((c) => {
    if (!`${c.name} ${c.email} ${c.city ?? ""}`.toLowerCase().includes(query.toLowerCase())) {
      return false;
    }
    if (segment === "acheteurs") return c.orderCount > 0;
    if (segment === "vip") return c.totalSpentEur >= 100;
    if (segment === "inactifs") return c.orderCount === 0;
    return true;
  });

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl tracking-wide">Clients</h1>
      <p className="mt-2 text-sm text-bone-300">
        {customers.length} compte{customers.length > 1 ? "s" : ""} — les totaux incluent les
        commandes invité rattachées par e-mail.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher nom, e-mail, ville…"
          className="w-full max-w-xs rounded-full border border-ink-700 bg-ink-950 px-5 py-2 text-sm outline-none transition-colors focus:border-gold-500"
        />
        {segments.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSegment(s.id)}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              segment === s.id
                ? "border-gold-500/60 bg-gold-500/10 text-gold-400"
                : "border-ink-700 text-bone-300 hover:text-bone-100"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-ink-700/60">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="bg-ink-900 text-left text-xs uppercase tracking-wider text-bone-300">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Localisation</th>
              <th className="px-4 py-3">Commandes</th>
              <th className="px-4 py-3">Total dépensé</th>
              <th className="px-4 py-3">Avis</th>
              <th className="px-4 py-3">Favoris</th>
              <th className="px-4 py-3">Inscrit le</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-700/60">
            {filtered.map((c) => (
              <tr key={c.id} className="bg-ink-900/40">
                <td className="px-4 py-3">
                  <p className="font-medium">{c.name}</p>
                  <p className="text-xs text-bone-300">{c.email}</p>
                </td>
                <td className="px-4 py-3 text-bone-300">
                  {c.city ? `${c.city}, ${c.country}` : "—"}
                </td>
                <td className="px-4 py-3">{c.orderCount}</td>
                <td className="px-4 py-3 font-semibold text-gold-400">
                  {formatPrice(c.totalSpentEur)}
                </td>
                <td className="px-4 py-3 text-bone-300">{c.reviewCount}</td>
                <td className="px-4 py-3 text-bone-300">{c.wishlistCount}</td>
                <td className="px-4 py-3 text-bone-300">
                  {new Date(c.createdAt).toLocaleDateString("fr-FR")}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-bone-300">
                  Aucun client ne correspond.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
