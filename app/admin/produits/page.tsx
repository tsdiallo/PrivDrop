import Link from "next/link";
import { formatPrice, products } from "@/lib/products";

export const metadata = { title: "Produits — Back office PrivDrop" };

const badgeLabel: Record<string, string> = {
  new: "New",
  sale: "Sale",
  soldout: "Épuisé",
};

export default function AdminProduitsPage() {
  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl tracking-wide">Produits</h1>
      <p className="mt-2 text-sm text-bone-300">
        Catalogue actuel ({products.length} produits). L&apos;édition et l&apos;import automatique
        arriveront avec la connexion fournisseurs (CJ / DSers) dans Intégrations API.
      </p>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-ink-700/60">
        <table className="w-full min-w-[36rem] text-sm">
          <thead className="bg-ink-900 text-left text-xs uppercase tracking-wider text-bone-300">
            <tr>
              <th className="px-4 py-3">Produit</th>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3">Prix</th>
              <th className="px-4 py-3">Prix barré</th>
              <th className="px-4 py-3">Badge</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-700/60">
            {products.map((p) => (
              <tr key={p.id} className="bg-ink-900/40">
                <td className="px-4 py-3">
                  <Link
                    href={`/produits/${p.slug}`}
                    className="font-medium hover:text-gold-400"
                  >
                    {p.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-bone-300">{p.category}</td>
                <td className="px-4 py-3 text-gold-400">{formatPrice(p.priceEur)}</td>
                <td className="px-4 py-3 text-bone-300">
                  {p.compareAtEur ? formatPrice(p.compareAtEur) : "—"}
                </td>
                <td className="px-4 py-3 text-bone-300">
                  {p.badge ? badgeLabel[p.badge] : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
