"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Group {
  id: string;
  title: string;
  settings: { key: string; source: "store" | "env" | null }[];
}

interface OrderSummary {
  status: "pending" | "paid" | "shipped" | "delivered" | "cancelled";
  totalEur: number;
}

interface ProductSummary {
  status: string;
  availability: string;
  marginAlert: boolean;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [products, setProducts] = useState<ProductSummary[] | null>(null);

  useEffect(() => {
    (async () => {
      const [settingsRes, ordersRes, productsRes] = await Promise.all([
        fetch("/api/admin/settings"),
        fetch("/api/admin/orders"),
        fetch("/api/admin/products"),
      ]);
      if (settingsRes.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setGroups(((await settingsRes.json()) as { groups: Group[] }).groups);
      setOrders(((await ordersRes.json()) as { orders: OrderSummary[] }).orders);
      setProducts(((await productsRes.json()) as { products: ProductSummary[] }).products);
    })().catch(() => {
      setGroups([]);
      setOrders([]);
      setProducts([]);
    });
  }, [router]);

  const published = products?.filter((p) => p.status === "published") ?? [];
  const soldOut = published.filter((p) => p.availability === "soldout").length;
  const marginAlerts = products?.filter((p) => p.marginAlert).length ?? 0;
  const integrations = groups?.flatMap((g) => (g.id === "securite" ? [] : g.settings)) ?? [];
  const configured = integrations.filter((s) => s.source !== null).length;
  const cashed = orders?.filter((o) => o.status !== "pending" && o.status !== "cancelled") ?? [];
  const revenue = cashed.reduce((sum, o) => sum + o.totalEur, 0);

  const cards = [
    {
      label: "Commandes",
      value: orders ? String(orders.length) : "…",
      href: "/admin/commandes",
    },
    {
      label: "CA encaissé",
      value: orders
        ? new Intl.NumberFormat("fr-FR", {
            style: "currency",
            currency: "EUR",
            minimumFractionDigits: 0,
          }).format(revenue)
        : "…",
      href: "/admin/commandes",
    },
    {
      label: "Produits publiés",
      value: products ? String(published.length) : "…",
      href: "/admin/produits",
    },
    { label: "En rupture", value: String(soldOut), href: "/admin/produits" },
    {
      label: "Alertes marge",
      value: products ? String(marginAlerts) : "…",
      href: "/admin/produits",
    },
    {
      label: "Intégrations configurées",
      value: groups ? `${configured}/${integrations.length}` : "…",
      href: "/admin/integrations",
    },
  ];

  return (
    <div className="max-w-5xl">
      <h1 className="font-display text-4xl font-bold tracking-tight">Tableau de bord</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-xl border border-border bg-white p-5 transition-colors hover:border-border-strong hover:shadow-sm"
          >
            <p className="text-sm text-text-muted">{card.label}</p>
            <p className="mt-2 font-display text-3xl font-bold text-accent">{card.value}</p>
          </Link>
        ))}
      </div>
      <div className="mt-10 rounded-xl border border-border bg-white p-6">
        <h2 className="font-display text-2xl font-bold tracking-tight">Prochaines actions</h2>
        <ul className="mt-4 space-y-2 text-sm text-text-muted">
          <li>
            1. Coller les clés API dans{" "}
            <Link href="/admin/integrations" className="font-medium text-accent hover:underline">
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
