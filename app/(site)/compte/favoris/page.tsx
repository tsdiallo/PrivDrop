"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/products";
import { useAccount } from "@/lib/use-account";
import type { PublicUser } from "@/lib/users-server";

export default function FavorisPage() {
  const { user, loading, setUser } = useAccount();
  const [products, setProducts] = useState<Product[]>([]);

  const wishlistKey = (user?.wishlist ?? []).join(",");
  useEffect(() => {
    if (!wishlistKey) {
      // Vider la grille quand la liste devient vide (retrait du dernier favori).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProducts([]);
      return;
    }
    fetch(`/api/products?ids=${wishlistKey}`)
      .then(async (res) => {
        if (res.ok) setProducts(((await res.json()) as { products: Product[] }).products);
      })
      .catch(() => undefined);
  }, [wishlistKey]);

  async function remove(productId: string) {
    const res = await fetch("/api/account/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    if (res.ok) setUser(((await res.json()) as { user: PublicUser }).user);
  }

  if (loading) return <p className="text-bone-300">Chargement…</p>;

  const order = new Map((user?.wishlist ?? []).map((id, i) => [id, i]));
  const favoris = [...products].sort(
    (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
  );

  return (
    <div>
      <h1 className="font-display text-4xl tracking-wide sm:text-5xl">Favoris</h1>

      {favoris.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-ink-700 p-10 text-center">
          <p className="font-medium">Ta liste d&apos;envies est vide</p>
          <p className="mt-2 text-sm text-bone-300">
            Le cœur ♥ sur chaque fiche produit garde tes trouvailles ici.
          </p>
          <Link
            href="/produits"
            className="mt-6 inline-block rounded-full bg-blood-600 px-8 py-3 font-medium transition-colors hover:bg-blood-500"
          >
            Explorer la boutique
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {favoris.map((product) => (
            <div key={product.id} className="relative">
              <ProductCard product={product} />
              <button
                type="button"
                onClick={() => void remove(product.id)}
                aria-label={`Retirer ${product.title} des favoris`}
                title="Retirer des favoris"
                className="absolute right-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-ink-950/80 text-blood-400 backdrop-blur transition-colors hover:bg-blood-600 hover:text-bone-100"
              >
                ♥
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
