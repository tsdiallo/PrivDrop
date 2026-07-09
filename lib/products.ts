// Couche de données du catalogue.
//
// Pour le MVP le catalogue est servi par des données mock ci-dessous.
// En V2 (headless), remplacer l'implémentation de `getBestSellers` /
// `getCategories` par des appels à l'API Shopify Storefront (GraphQL)
// sans toucher aux composants : ils ne dépendent que des types exportés.

export type Badge = "new" | "sale" | "soldout" | null;

export interface Product {
  id: string;
  slug: string;
  title: string;
  category: string;
  priceEur: number;
  compareAtEur: number | null;
  badge: Badge;
  /** Dégradé placeholder en attendant les photos produits détourées. */
  art: { from: string; to: string; glyph: string };
}

export interface Category {
  slug: string;
  title: string;
  tagline: string;
  art: { from: string; to: string; glyph: string };
}

export const categories: Category[] = [
  {
    slug: "figurines",
    title: "Figurines",
    tagline: "Éditions collector et pièces de vitrine",
    art: { from: "#3b0d15", to: "#0a0a0a", glyph: "鬼" },
  },
  {
    slug: "vetements",
    title: "Vêtements",
    tagline: "Streetwear inspiré du Japon féodal",
    art: { from: "#1d1b2e", to: "#0a0a0a", glyph: "侍" },
  },
  {
    slug: "katanas",
    title: "Katanas",
    tagline: "Répliques décoratives forgées pour l'affichage",
    art: { from: "#2e2410", to: "#0a0a0a", glyph: "刀" },
  },
  {
    slug: "accessoires",
    title: "Accessoires",
    tagline: "Le détail qui complète la panoplie",
    art: { from: "#0f2320", to: "#0a0a0a", glyph: "炎" },
  },
];

export const products: Product[] = [
  {
    id: "p1",
    slug: "figurine-demon-ecarlate",
    title: "Figurine Démon Écarlate — 24 cm",
    category: "Figurines",
    priceEur: 79,
    compareAtEur: 99,
    badge: "sale",
    art: { from: "#7f1d1d", to: "#111013", glyph: "鬼" },
  },
  {
    id: "p2",
    slug: "hoodie-ronin-noir",
    title: "Hoodie Rōnin — Broderie or",
    category: "Vêtements",
    priceEur: 59,
    compareAtEur: null,
    badge: "new",
    art: { from: "#27272a", to: "#111013", glyph: "浪" },
  },
  {
    id: "p3",
    slug: "katana-lune-carmin",
    title: "Katana Lune Carmin — Réplique déco",
    category: "Katanas",
    priceEur: 129,
    compareAtEur: 159,
    badge: "sale",
    art: { from: "#4c1d24", to: "#111013", glyph: "月" },
  },
  {
    id: "p4",
    slug: "figurine-sabreur-celeste",
    title: "Figurine Sabreur Céleste — 18 cm",
    category: "Figurines",
    priceEur: 64,
    compareAtEur: null,
    badge: null,
    art: { from: "#1e3a5f", to: "#111013", glyph: "天" },
  },
  {
    id: "p5",
    slug: "tee-encre-de-combat",
    title: "T-shirt Encre de Combat",
    category: "Vêtements",
    priceEur: 29,
    compareAtEur: null,
    badge: "new",
    art: { from: "#18181b", to: "#111013", glyph: "墨" },
  },
  {
    id: "p6",
    slug: "bague-serment-du-loup",
    title: "Bague Serment du Loup — Acier",
    category: "Accessoires",
    priceEur: 24,
    compareAtEur: 34,
    badge: "soldout",
    art: { from: "#3f3f46", to: "#111013", glyph: "狼" },
  },
  {
    id: "p7",
    slug: "poster-toile-shura",
    title: "Toile murale Shura — 60×90",
    category: "Accessoires",
    priceEur: 39,
    compareAtEur: null,
    badge: null,
    art: { from: "#581c1c", to: "#111013", glyph: "修" },
  },
  {
    id: "p8",
    slug: "veste-kimono-nuit-doree",
    title: "Veste kimono Nuit Dorée",
    category: "Vêtements",
    priceEur: 89,
    compareAtEur: 109,
    badge: "sale",
    art: { from: "#713f12", to: "#111013", glyph: "夜" },
  },
];

export function getBestSellers(): Product[] {
  return products;
}

export function getCategories(): Category[] {
  return categories;
}

export function formatPrice(eur: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
  }).format(eur);
}
