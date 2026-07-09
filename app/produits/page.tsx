import type { Metadata } from "next";
import ProductCard from "@/components/ProductCard";
import { getCategories, getProductsByCategory } from "@/lib/products";

export const metadata: Metadata = {
  title: "Boutique — PrivDrop",
  description:
    "Figurines collector, streetwear, katanas déco et accessoires Shonen. Tout l'arsenal PrivDrop.",
};

export default function ProduitsPage() {
  const categories = getCategories();
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <p className="text-sm uppercase tracking-[0.3em] text-gold-400">La boutique</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide sm:text-7xl">
        Tout l&apos;arsenal
      </h1>
      <p className="mt-4 max-w-xl text-bone-300">
        Chaque pièce est sélectionnée, testée et suivie jusqu&apos;à ta porte.
        Choisis ton camp.
      </p>

      {categories.map((cat) => {
        const items = getProductsByCategory(cat.slug);
        if (items.length === 0) return null;
        return (
          <section key={cat.slug} id={cat.slug} className="scroll-mt-24 pt-14">
            <div className="flex items-baseline gap-4">
              <h2 className="font-display text-3xl tracking-wide sm:text-4xl">{cat.title}</h2>
              <span className="text-sm text-bone-300">{cat.tagline}</span>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
