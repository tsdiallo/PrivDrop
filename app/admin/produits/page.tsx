"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/products";

interface ProductRow {
  id: string;
  slug: string;
  title: string;
  status: string;
  category: string;
  priceEur: number;
  compareAtEur: number | null;
  availability: string;
  variantCount: number;
  ratingCount: number;
  updatedAt: string;
  costEur: number | null;
  marginPct: number | null;
  marginAlert: boolean;
}

const statusMeta: Record<string, { label: string; className: string }> = {
  published: { label: "Publié", className: "bg-emerald-500/15 text-emerald-400" },
  draft: { label: "Brouillon", className: "bg-gold-500/15 text-gold-400" },
  archived: { label: "Archivé", className: "bg-ink-700 text-bone-300/60" },
};

const availabilityLabel: Record<string, string> = {
  in_stock: "En stock",
  low: "Stock faible",
  soldout: "Épuisé",
};

export default function AdminProduitsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<ProductRow[] | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    fetch("/api/admin/products")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setRows(((await res.json()) as { products: ProductRow[] }).products);
      })
      .catch(() => setRows([]));
  }, [router]);

  if (!rows) return <p className="text-bone-300">Chargement…</p>;

  const filtered = rows.filter((r) =>
    `${r.title} ${r.category}`.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl tracking-wide">Produits</h1>
        <Link
          href="/admin/produits/nouveau"
          className="rounded-full bg-blood-600 px-6 py-2.5 text-sm font-medium transition-colors hover:bg-blood-500"
        >
          + Nouveau produit
        </Link>
      </div>

      <input
        type="search"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filtrer par titre ou catégorie…"
        className="mt-6 w-full max-w-sm rounded-full border border-ink-700 bg-ink-950 px-5 py-2 text-sm outline-none transition-colors focus:border-gold-500"
      />

      <div className="mt-4 overflow-x-auto rounded-2xl border border-ink-700/60">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="bg-ink-900 text-left text-xs uppercase tracking-wider text-bone-300">
            <tr>
              <th className="px-4 py-3">Produit</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3">Prix</th>
              <th className="px-4 py-3">Marge</th>
              <th className="px-4 py-3">Dispo</th>
              <th className="px-4 py-3">Variantes</th>
              <th className="px-4 py-3">Avis</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-700/60">
            {filtered.map((p) => (
              <tr key={p.id} className="bg-ink-900/40 transition-colors hover:bg-ink-900">
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/produits/${p.id}`}
                    className="font-medium hover:text-gold-400"
                  >
                    {p.title}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      statusMeta[p.status]?.className ?? ""
                    }`}
                  >
                    {statusMeta[p.status]?.label ?? p.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-bone-300">{p.category}</td>
                <td className="px-4 py-3 text-gold-400">
                  {formatPrice(p.priceEur)}
                  {p.compareAtEur && (
                    <span className="ml-1.5 text-xs text-bone-300 line-through">
                      {formatPrice(p.compareAtEur)}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {p.marginPct === null ? (
                    <span className="text-bone-300/50" title="Aucun sourcing fournisseur">
                      —
                    </span>
                  ) : (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        p.marginAlert
                          ? "bg-blood-600/15 text-blood-400"
                          : "bg-emerald-500/15 text-emerald-400"
                      }`}
                      title={p.costEur !== null ? `Coût total ${p.costEur.toFixed(2)} €` : undefined}
                    >
                      {p.marginAlert && "⚠ "}
                      {p.marginPct} %
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-bone-300">
                  {availabilityLabel[p.availability] ?? p.availability}
                </td>
                <td className="px-4 py-3 text-bone-300">{p.variantCount || "—"}</td>
                <td className="px-4 py-3 text-bone-300">{p.ratingCount}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-bone-300">
                  Aucun produit ne correspond.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
