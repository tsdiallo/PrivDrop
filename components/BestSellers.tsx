import { getBestSellers } from "@/lib/catalog";
import ProductCard from "./ProductCard";

export default async function BestSellers() {
  const products = await getBestSellers();
  return (
    <section id="best-sellers" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="flex items-end justify-between">
        <h2 className="font-display text-4xl tracking-wide sm:text-5xl">Best Sellers</h2>
        <span className="text-sm text-bone-300">Restock chaque vendredi</span>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
