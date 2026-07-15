const reassurance = [
  { title: "Livraison suivie", detail: "Numéro de tracking sur chaque commande" },
  { title: "Retours 30 jours", detail: "Satisfait ou remboursé, sans discussion" },
  { title: "Paiement sécurisé", detail: "CB, Apple Pay, Google Pay & mobile money" },
];

const links: Record<string, { label: string; href: string }[]> = {
  Boutique: [
    { label: "Figurines", href: "/produits?cat=figurines" },
    { label: "Vêtements", href: "/produits?cat=vetements" },
    { label: "Katanas", href: "/produits?cat=katanas" },
    { label: "Accessoires", href: "/produits?cat=accessoires" },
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

const payments = [
  "Visa",
  "Mastercard",
  "Apple Pay",
  "Google Pay",
  "Orange Money",
  "MTN MoMo",
  "Wave",
];

export default function Footer() {
  return (
    <footer className="border-t border-ink-700/60 bg-ink-900">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-6 border-b border-ink-700/60 pb-10 sm:grid-cols-3">
          {reassurance.map((item) => (
            <div key={item.title}>
              <h3 className="font-medium text-gold-400">{item.title}</h3>
              <p className="mt-1 text-sm text-bone-300">{item.detail}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-8 py-10 sm:grid-cols-4">
          <div>
            <p className="font-display text-2xl tracking-widest">
              PRIV<span className="text-blood-500">DROP</span>
            </p>
            <p className="mt-2 text-sm text-bone-300">L&apos;arsenal Shonen premium.</p>
          </div>
          {Object.entries(links).map(([section, items]) => (
            <div key={section}>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-bone-300">
                {section}
              </h3>
              <ul className="mt-3 space-y-2 text-sm">
                {items.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="text-bone-300 transition-colors hover:text-bone-100"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col items-center justify-between gap-4 border-t border-ink-700/60 pt-8 sm:flex-row">
          <p className="text-xs text-bone-300">
            © {new Date().getFullYear()} PrivDrop. Produits officiels ou créations
            originales — aucune contrefaçon.
          </p>
          <ul className="flex flex-wrap justify-center gap-2">
            {payments.map((payment) => (
              <li
                key={payment}
                className="rounded border border-ink-700 px-2 py-1 text-[11px] text-bone-300"
              >
                {payment}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
