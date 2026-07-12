"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Journal d'activité : toutes les mutations admin (produits, fournisseurs,
// sourcing, commandes, réglages) avec horodatage.

interface Entry {
  id: string;
  createdAt: string;
  action: string;
  entity: string;
  summary: string;
}

const entityMeta: Record<string, { label: string; className: string }> = {
  product: { label: "Produit", className: "bg-blood-600/15 text-blood-400" },
  supplier: { label: "Fournisseur", className: "bg-gold-500/15 text-gold-400" },
  link: { label: "Sourcing", className: "bg-emerald-500/15 text-emerald-400" },
  order: { label: "Commande", className: "bg-ink-700 text-bone-100" },
  settings: { label: "Réglages", className: "bg-ink-700 text-bone-300" },
};

export default function AdminActivitePage() {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    fetch("/api/admin/audit")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setEntries(((await res.json()) as { entries: Entry[] }).entries);
      })
      .catch(() => setEntries([]));
  }, [router]);

  if (!entries) return <p className="text-bone-300">Chargement…</p>;

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl tracking-wide">Activité</h1>
      <p className="mt-2 text-sm text-bone-300">
        Journal des {entries.length} dernières actions d&apos;administration.
      </p>

      {entries.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-ink-700 p-10 text-center text-sm text-bone-300">
          Aucune activité enregistrée pour l&apos;instant.
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {entries.map((entry) => {
            const meta = entityMeta[entry.entity] ?? {
              label: entry.entity,
              className: "bg-ink-700 text-bone-300",
            };
            return (
              <li
                key={entry.id}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl border border-ink-700/60 bg-ink-900 px-4 py-3 text-sm"
              >
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}
                >
                  {meta.label}
                </span>
                <span className="min-w-0 flex-1">{entry.summary}</span>
                <span className="text-xs text-bone-300">
                  {new Date(entry.createdAt).toLocaleString("fr-FR", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
