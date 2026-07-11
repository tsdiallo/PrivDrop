"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { products } from "@/lib/products";

interface Group {
  id: string;
  title: string;
  settings: { key: string; source: "store" | "env" | null }[];
}

export default function AdminDashboard() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[] | null>(null);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/settings");
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = (await res.json()) as { groups: Group[] };
      setGroups(data.groups);
    })().catch(() => setGroups([]));
  }, [router]);

  const soldOut = products.filter((p) => p.badge === "soldout").length;
  const integrations = groups?.flatMap((g) => (g.id === "securite" ? [] : g.settings)) ?? [];
  const configured = integrations.filter((s) => s.source !== null).length;

  const cards = [
    { label: "Produits au catalogue", value: String(products.length), href: "/admin/produits" },
    { label: "En rupture", value: String(soldOut), href: "/admin/produits" },
    {
      label: "Intégrations configurées",
      value: groups ? `${configured}/${integrations.length}` : "…",
      href: "/admin/integrations",
    },
  ];

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl tracking-wide">Tableau de bord</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-2xl border border-ink-700/60 bg-ink-900 p-5 transition-colors hover:border-gold-500/40"
          >
            <p className="text-sm text-bone-300">{card.label}</p>
            <p className="mt-2 font-display text-4xl text-gold-400">{card.value}</p>
          </Link>
        ))}
      </div>
      <div className="mt-10 rounded-2xl border border-ink-700/60 bg-ink-900 p-6">
        <h2 className="font-display text-2xl tracking-wide">Prochaines actions</h2>
        <ul className="mt-4 space-y-2 text-sm text-bone-300">
          <li>
            1. Coller les clés API dans{" "}
            <Link href="/admin/integrations" className="text-gold-400 hover:underline">
              Intégrations API
            </Link>{" "}
            (paiements, fournisseurs, marketing).
          </li>
          <li>2. Changer le mot de passe administrateur (section Sécurité).</li>
          <li>3. Connecter les fournisseurs pour activer l&apos;import produits automatique.</li>
        </ul>
      </div>
    </div>
  );
}
