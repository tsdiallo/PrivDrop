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
  draft: { label: "Brouillon", className: "bg-amber-50 text-amber-800" },
  archived: { label: "Archivé", className: "bg-surface-subtle text-text-muted" },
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

  if (!rows) return <p className="text-text-muted">Chargement…</p>;

  const filtered = rows.filter((r) =>
    `${r.title} ${r.category}`.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl font-bold tracking-tight">Produits</h1>
        <Link
          href="/admin/produits/nouveau"
          className="rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          + Nouveau produit
        </Link>
      </div>

      <input
        type="search"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filtrer par titre ou catégorie…"
        className="mt-6 w-full max-w-sm rounded-lg border border-border bg-white px-4 py-2.5 text-sm outline-none transition-colors placeholder:text-text-soft focus:border-accent"
      />

      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="bg-surface-subtle text-left text-xs uppercase tracking-wider text-text-muted">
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
          <tbody className="divide-y divide-border">
            {filtered.map((p) => (
              <tr key={p.id} className="bg-white transition-colors hover:bg-surface-subtle">
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/produits/${p.id}`}
                    className="font-medium hover:text-accent"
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
                <td className="px-4 py-3 text-text-muted">{p.category}</td>
                <td className="px-4 py-3 font-semibold text-accent">
                  {formatPrice(p.priceEur)}
                  {p.compareAtEur && (
                    <span className="ml-1.5 text-xs font-normal text-text-soft line-through">
                      {formatPrice(p.compareAtEur)}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {p.marginPct === null ? (
                    <span className="text-text-soft" title="Aucun sourcing fournisseur">
                      —
                    </span>
                  ) : (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        p.marginAlert
                          ? "bg-red-50 text-red-700"
                          : "bg-emerald-500/15 text-emerald-400"
                      }`}
                      title={p.costEur !== null ? `Coût total ${p.costEur.toFixed(2)} €` : undefined}
                    >
                      {p.marginAlert && "⚠ "}
                      {p.marginPct} %
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-text-muted">
                  {availabilityLabel[p.availability] ?? p.availability}
                </td>
                <td className="px-4 py-3 text-text-muted">{p.variantCount || "—"}</td>
                <td className="px-4 py-3 text-text-muted">{p.ratingCount}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-text-muted">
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
