// Types partagés du catalogue (client et serveur) + helpers d'affichage.
// L'accès aux données vit côté serveur dans lib/catalog.ts (Prisma).

export type Badge = "new" | "sale" | "soldout" | null;
export type Availability = "in_stock" | "low" | "soldout";

export interface ProductVariantData {
  id: string;
  title: string;
  sku: string | null;
  /** null = prix du produit parent. */
  priceEur: number | null;
  availability: Availability;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  category: string;
  categorySlug: string;
  priceEur: number;
  compareAtEur: number | null;
  availability: Availability;
  /** Badge d'affichage dérivé (new / sale / soldout). */
  badge: Badge;
  shortDescription: string;
  description: string;
  seoTitle: string | null;
  seoDescription: string | null;
  rating: { stars: number; count: number };
  /** Dégradé placeholder en attendant les photos produits détourées. */
  art: { from: string; to: string; glyph: string };
  images: { url: string; alt: string }[];
  variants: ProductVariantData[];
}

export interface Category {
  slug: string;
  title: string;
  tagline: string;
  art: { from: string; to: string; glyph: string };
}

export type SortKey = "pertinence" | "prix-asc" | "prix-desc" | "note" | "nouveaute";

export function formatPrice(eur: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
  }).format(eur);
}

/** Prix effectif d'une ligne : variante si elle en porte un, produit sinon. */
export function effectivePrice(product: Product, variantId?: string | null): number {
  const variant = variantId ? product.variants.find((v) => v.id === variantId) : undefined;
  return variant?.priceEur ?? product.priceEur;
}
