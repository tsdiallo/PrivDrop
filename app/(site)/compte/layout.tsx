"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Coquille de l'espace client : garde d'authentification + sous-navigation.
// La page de connexion vit sous le même segment mais échappe à la garde.

const links = [
  { href: "/compte", label: "Aperçu" },
  { href: "/compte/commandes", label: "Mes commandes" },
  { href: "/compte/adresses", label: "Adresses" },
  { href: "/compte/favoris", label: "Favoris" },
  { href: "/compte/parametres", label: "Paramètres" },
];

export default function CompteLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/compte/connexion";
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (isLoginPage) return;
    let cancelled = false;
    fetch("/api/auth/me").then((res) => {
      if (cancelled) return;
      if (res.status === 401) {
        router.replace(`/compte/connexion?next=${encodeURIComponent(pathname)}`);
      } else {
        setChecked(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isLoginPage, pathname, router]);

  if (isLoginPage) return <>{children}</>;
  if (!checked) {
    return <p className="mx-auto max-w-6xl px-4 py-16 text-bone-300 sm:px-6">Chargement…</p>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="text-sm uppercase tracking-[0.3em] text-gold-400">Espace client</p>
      <div className="mt-4 flex flex-col gap-8 md:flex-row">
        <nav className="flex gap-1 overflow-x-auto text-sm md:w-52 md:shrink-0 md:flex-col">
          {links.map((link) => {
            const active =
              link.href === "/compte" ? pathname === "/compte" : pathname.startsWith(link.href);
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
        </nav>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
