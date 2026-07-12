import type { Metadata } from "next";
import CatalogFilters from "@/components/CatalogFilters";
import ProductCard from "@/components/ProductCard";
import { getCategories, searchProducts } from "@/lib/catalog";
import type { SortKey } from "@/lib/products";

export const metadata: Metadata = {
  title: "Boutique — PrivDrop",
  description:
    "Figurines collector, streetwear, katanas déco et accessoires Shonen. Tout l'arsenal PrivDrop.",
};

const sortKeys: SortKey[] = ["pertinence", "prix-asc", "prix-desc", "note", "nouveaute"];

interface Props {
  searchParams: Promise<{ q?: string; cat?: string; tri?: string }>;
}

export default async function ProduitsPage({ searchParams }: Props) {
  const params = await searchParams;
  const tri: SortKey = sortKeys.includes(params.tri as SortKey)
    ? (params.tri as SortKey)
    : "pertinence";
  const [results, categories] = await Promise.all([
    searchProducts({ q: params.q, cat: params.cat, tri }),
    getCategories(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <p className="text-sm uppercase tracking-[0.3em] text-gold-400">La boutique</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide sm:text-7xl">
        Tout l&apos;arsenal
      </h1>
      <p className="mt-4 max-w-xl text-bone-300">
        Chaque pièce est sélectionnée, testée et suivie jusqu&apos;à ta porte. Cherche,
        filtre, choisis ton camp.
      </p>

      <CatalogFilters
        q={params.q}
        cat={params.cat}
        tri={tri}
        count={results.length}
        categories={categories}
      />

      {results.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-ink-700 p-12 text-center">
          <p className="font-medium">Aucun résultat</p>
          <p className="mt-2 text-sm text-bone-300">
            Essaie un autre mot-clé ou retire un filtre — l&apos;arsenal s&apos;agrandit chaque
            semaine.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {results.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
