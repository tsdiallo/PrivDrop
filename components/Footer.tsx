const reassurance = [
  { title: "Livraison suivie", detail: "Numéro de tracking sur chaque commande" },
  { title: "Retours 30 jours", detail: "Satisfait ou remboursé, sans discussion" },
  { title: "Paiement sécurisé", detail: "CB, Apple Pay, PayPal & mobile money" },
];

const links = {
  Boutique: ["Figurines", "Vêtements", "Katanas", "Accessoires"],
  Aide: ["FAQ", "Suivi de commande", "Contact", "Livraison & retours"],
  Légal: ["CGV", "Mentions légales", "Confidentialité", "Cookies"],
};

const payments = ["Visa", "Mastercard", "Apple Pay", "PayPal", "Orange Money", "MTN MoMo", "Wave"];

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
                {items.map((label) => (
                  <li key={label}>
                    <a href="#" className="text-bone-300 transition-colors hover:text-bone-100">
                      {label}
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
            {payments.map((p) => (
              <li
                key={p}
                className="rounded border border-ink-700 px-2 py-1 text-[11px] text-bone-300"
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
