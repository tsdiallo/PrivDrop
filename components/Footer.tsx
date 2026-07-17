const reassurance = [
  { title: "Livraison suivie", detail: "Numéro de tracking sur chaque commande" },
  { title: "Retours 30 jours", detail: "Satisfait ou remboursé, sans discussion" },
  { title: "Paiement sécurisé", detail: "CB, Apple Pay, PayPal & mobile money" },
];

const links: Record<string, { label: string; href: string }[]> = {
  Boutique: [
    { label: "High-Tech", href: "/produits?cat=high-tech" },
    { label: "Maison & Cuisine", href: "/produits?cat=maison-cuisine" },
    { label: "Mode & Beauté", href: "/produits?cat=mode-beaute" },
    { label: "Sport & Loisirs", href: "/produits?cat=sport-loisirs" },
  ],
  Aide: [
    { label: "FAQ", href: "/infos/faq" },
    { label: "Suivi de commande", href: "/compte/commandes" },
    { label: "Livraison & retours", href: "/infos/livraison-retours" },
  ],
  Légal: [
    { label: "CGV", href: "/infos/cgv" },
    { label: "Mentions légales", href: "/infos/mentions-legales" },
    { label: "Confidentialité", href: "/infos/confidentialite" },
  ],
};

const payments = ["Visa", "Mastercard", "Apple Pay", "PayPal", "Orange Money", "MTN MoMo", "Wave"];

export default function Footer() {
  return (
    <footer className="border-t border-border bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-6 border-b border-border pb-10 sm:grid-cols-3">
          {reassurance.map((item) => (
            <div key={item.title}>
              <h3 className="font-semibold text-text">{item.title}</h3>
              <p className="mt-1 text-sm text-text-muted">{item.detail}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-8 py-10 sm:grid-cols-4">
          <div>
            <p className="font-display text-xl font-extrabold tracking-tight">
              PRIV<span className="text-blood-500">DROP</span>
            </p>
            <p className="mt-2 text-sm text-text-muted">Vos envies, simplement.</p>
          </div>
          {Object.entries(links).map(([section, items]) => (
            <div key={section}>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-text-muted">
                {section}
              </h3>
              <ul className="mt-3 space-y-2 text-sm">
                {items.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="text-text-muted transition-colors hover:text-text"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col items-center justify-between gap-4 border-t border-border pt-8 sm:flex-row">
          <p className="text-xs text-text-muted">
            © {new Date().getFullYear()} PrivDrop. Tous droits réservés.
          </p>
          <ul className="flex flex-wrap justify-center gap-2">
            {payments.map((p) => (
              <li
                key={p}
                className="rounded border border-border px-2 py-1 text-[11px] text-text-muted"
              >
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
