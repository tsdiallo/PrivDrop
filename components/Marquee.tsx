const items = [
  "★★★★★ « Qualité de figurine irréprochable » — Aïcha, Dakar",
  "Livraison suivie 10–20 j",
  "Paiement Orange Money · MTN MoMo · Wave",
  "-10 % avec le code LEGENDE",
  "★★★★★ « Le hoodie Rōnin est devenu mon uniforme » — Théo, Paris",
  "Retours gratuits 30 jours",
  "Paiement sécurisé CB · Apple Pay · PayPal",
];

export default function Marquee() {
  const line = items.join("   ✦   ");
  return (
    <div className="overflow-hidden border-y border-ink-700/60 bg-ink-900 py-3">
      <div className="flex w-max animate-marquee gap-12 whitespace-nowrap text-sm tracking-wide text-bone-300 motion-reduce:animate-none">
        <span>{line}</span>
        <span aria-hidden>{line}</span>
      </div>
    </div>
  );
}
