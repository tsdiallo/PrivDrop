import type { Metadata } from "next";
import CatalogFilters from "@/components/CatalogFilters";
import ProductCard from "@/components/ProductCard";
import { getCategories, searchProducts } from "@/lib/catalog";
import type { SortKey } from "@/lib/products";

export const metadata: Metadata = {
  title: "Catalogue — PrivDrop",
  description:
    "Explorez le catalogue généraliste PrivDrop : maison, high-tech, mode, beauté, loisirs et produits du quotidien.",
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
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">Catalogue</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
        Tous les produits
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-relaxed text-text-muted sm:text-lg">
        Explorez notre sélection et trouvez facilement ce qu&apos;il vous faut. Recherchez,
        filtrez et comparez en quelques instants.
      </p>

      <CatalogFilters
        q={params.q}
        cat={params.cat}
        tri={tri}
        count={results.length}
        categories={categories}
      />

      {results.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed border-border-strong bg-white p-10 text-center sm:p-12">
          <p className="font-display font-semibold">Aucun produit trouvé</p>
          <p className="mt-2 text-sm text-text-muted">
            Essayez un autre mot-clé ou retirez un filtre pour élargir les résultats.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4">
          {results.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
