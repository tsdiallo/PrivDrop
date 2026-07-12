"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/produits", label: "Produits" },
  { href: "/admin/import", label: "Import produit" },
  { href: "/admin/fournisseurs", label: "Fournisseurs" },
  { href: "/admin/commandes", label: "Commandes" },
  { href: "/admin/clients", label: "Clients" },
  { href: "/admin/promotions", label: "Promotions" },
  { href: "/admin/contenu", label: "Contenu" },
  { href: "/admin/parametres", label: "Paramètres" },
  { href: "/admin/activite", label: "Activité" },
  { href: "/admin/integrations", label: "Intégrations API" },
  { href: "/admin/equipe", label: "Équipe" },
];

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.push("/admin/login");
  }

  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 text-sm md:flex-col md:pb-0">
      {links.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`whitespace-nowrap rounded-lg px-3 py-2 transition-colors ${
              active
                ? "bg-blood-600/15 text-bone-100"
                : "text-bone-300 hover:bg-ink-800 hover:text-bone-100"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
      <div className="md:mt-6 md:border-t md:border-ink-700/60 md:pt-4">
        <Link
          href="/"
          className="block whitespace-nowrap rounded-lg px-3 py-2 text-bone-300 transition-colors hover:bg-ink-800 hover:text-bone-100"
        >
          ← Voir la boutique
        </Link>
        <button
          type="button"
          onClick={logout}
          className="block w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-bone-300 transition-colors hover:bg-ink-800 hover:text-blood-400"
        >
          Se déconnecter
        </button>
      </div>
    </nav>
  );
}
