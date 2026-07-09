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
  categorySlug: string;
  priceEur: number;
  compareAtEur: number | null;
  badge: Badge;
  description: string;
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
    categorySlug: "figurines",
    priceEur: 79,
    compareAtEur: 99,
    badge: "sale",
    description:
      "Sculptée dans un PVC dense de 24 cm, la Figurine Démon Écarlate capture l'instant où le masque se fend. Peinture appliquée à la main, socle effet lave et regard qui suit la lumière : une pièce de vitrine, pas un jouet.",
    art: { from: "#7f1d1d", to: "#111013", glyph: "鬼" },
  },
  {
    id: "p2",
    slug: "hoodie-ronin-noir",
    title: "Hoodie Rōnin — Broderie or",
    category: "Vêtements",
    categorySlug: "vetements",
    priceEur: 59,
    compareAtEur: null,
    badge: "new",
    description:
      "Molleton lourd 400 g/m², coupe oversize et broderie or au fil métallisé sur la poitrine. Le hoodie Rōnin se porte comme une armure d'entraînement : discret de loin, redoutable de près.",
    art: { from: "#27272a", to: "#111013", glyph: "浪" },
  },
  {
    id: "p3",
    slug: "katana-lune-carmin",
    title: "Katana Lune Carmin — Réplique déco",
    category: "Katanas",
    categorySlug: "katanas",
    priceEur: 129,
    compareAtEur: 159,
    badge: "sale",
    description:
      "Réplique décorative non affûtée de 100 cm, lame acier inox à reflet carmin, tsuba gravée à la lune et fourreau laqué noir. Livrée avec son support de présentation en bois sombre.",
    art: { from: "#4c1d24", to: "#111013", glyph: "月" },
  },
  {
    id: "p4",
    slug: "figurine-sabreur-celeste",
    title: "Figurine Sabreur Céleste — 18 cm",
    category: "Figurines",
    categorySlug: "figurines",
    priceEur: 64,
    compareAtEur: null,
    badge: null,
    description:
      "18 cm de tension avant la frappe : cape figée en plein vent, lame translucide bleu ciel et socle nuage. Le Sabreur Céleste apporte la contre-note froide à toute collection dominée par le rouge.",
    art: { from: "#1e3a5f", to: "#111013", glyph: "天" },
  },
  {
    id: "p5",
    slug: "tee-encre-de-combat",
    title: "T-shirt Encre de Combat",
    category: "Vêtements",
    categorySlug: "vetements",
    priceEur: 29,
    compareAtEur: null,
    badge: "new",
    description:
      "Coton peigné 220 g/m², sérigraphie encre de Chine grand format dans le dos et kanji discret au cœur. Coupe droite, col renforcé : le t-shirt qui survit aux entraînements comme aux lavages.",
    art: { from: "#18181b", to: "#111013", glyph: "墨" },
  },
  {
    id: "p6",
    slug: "bague-serment-du-loup",
    title: "Bague Serment du Loup — Acier",
    category: "Accessoires",
    categorySlug: "accessoires",
    priceEur: 24,
    compareAtEur: 34,
    badge: "soldout",
    description:
      "Acier inoxydable brossé, tête de loup gravée en creux et intérieur poli miroir. La bague Serment du Loup se transmet plus qu'elle ne s'achète — d'où les ruptures régulières.",
    art: { from: "#3f3f46", to: "#111013", glyph: "狼" },
  },
  {
    id: "p7",
    slug: "poster-toile-shura",
    title: "Toile murale Shura — 60×90",
    category: "Accessoires",
    categorySlug: "accessoires",
    priceEur: 39,
    compareAtEur: null,
    badge: null,
    description:
      "Impression sur toile tendue 60×90 cm, encres pigmentaires résistantes aux UV. La scène Shura — duel sous la pluie rouge — transforme n'importe quel mur en page de manga grand format.",
    art: { from: "#581c1c", to: "#111013", glyph: "修" },
  },
  {
    id: "p8",
    slug: "veste-kimono-nuit-doree",
    title: "Veste kimono Nuit Dorée",
    category: "Vêtements",
    categorySlug: "vetements",
    priceEur: 89,
    compareAtEur: 109,
    badge: "sale",
    description:
      "Veste kimono légère à motif nuit dorée tissé jacquard, ceinture assortie et doublure satinée. Se porte ouverte sur un t-shirt noir ou fermée en pièce forte — dans les deux cas, on ne voit qu'elle.",
    art: { from: "#713f12", to: "#111013", glyph: "夜" },
  },
];

export function getBestSellers(): Product[] {
  return products;
}

export function getCategories(): Category[] {
  return categories;
}

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getProductsByCategory(categorySlug: string): Product[] {
  return products.filter((p) => p.categorySlug === categorySlug);
}

export function formatPrice(eur: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
  }).format(eur);
}
