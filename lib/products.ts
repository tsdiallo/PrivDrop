// Couche de données du catalogue.
//
// Pour le MVP le catalogue est servi par des données mock ci-dessous.
// En V2 (headless), remplacer l'implémentation des accesseurs par des appels
// à l'API Shopify Storefront (GraphQL) ou au backend maison sans toucher aux
// composants : ils ne dépendent que des types exportés.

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
  rating: { stars: number; count: number };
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
    rating: { stars: 4.8, count: 214 },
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
    rating: { stars: 4.7, count: 156 },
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
    rating: { stars: 4.9, count: 98 },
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
    rating: { stars: 4.6, count: 87 },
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
    rating: { stars: 4.5, count: 312 },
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
    rating: { stars: 4.8, count: 421 },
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
    rating: { stars: 4.4, count: 143 },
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
    rating: { stars: 4.7, count: 76 },
    description:
      "Veste kimono légère à motif nuit dorée tissé jacquard, ceinture assortie et doublure satinée. Se porte ouverte sur un t-shirt noir ou fermée en pièce forte — dans les deux cas, on ne voit qu'elle.",
    art: { from: "#713f12", to: "#111013", glyph: "夜" },
  },
  {
    id: "p9",
    slug: "lampe-led-torii",
    title: "Lampe LED Torii — Néon 2D",
    category: "Accessoires",
    categorySlug: "accessoires",
    priceEur: 34,
    compareAtEur: null,
    badge: "new",
    rating: { stars: 4.6, count: 189 },
    description:
      "Portique torii en néon LED 2D, halo rouge sang réglable en intensité, alimentation USB. Posée sur un bureau ou une étagère, elle installe l'ambiance sanctuaire en un interrupteur.",
    art: { from: "#8a1c1c", to: "#111013", glyph: "門" },
  },
  {
    id: "p10",
    slug: "sneakers-ombre-rouge",
    title: "Sneakers Ombre Rouge",
    category: "Vêtements",
    categorySlug: "vetements",
    priceEur: 74,
    compareAtEur: 94,
    badge: "sale",
    rating: { stars: 4.5, count: 231 },
    description:
      "Silhouette montante noir mat, semelle crantée et lacets rouges tressés façon sageo. Empiècement réfléchissant au talon : visibles la nuit, insaisissables le jour.",
    art: { from: "#1c1c22", to: "#111013", glyph: "影" },
  },
  {
    id: "p11",
    slug: "casquette-kanji-brode",
    title: "Casquette Kanji Brodé",
    category: "Vêtements",
    categorySlug: "vetements",
    priceEur: 22,
    compareAtEur: null,
    badge: null,
    rating: { stars: 4.3, count: 178 },
    description:
      "Casquette structurée six panneaux, kanji « combat » brodé ton or sur noir profond, boucle métal réglable. La touche finale d'une tenue qui ne crie pas mais s'impose.",
    art: { from: "#26221a", to: "#111013", glyph: "戦" },
  },
  {
    id: "p12",
    slug: "tapis-souris-xxl-champ-de-bataille",
    title: "Tapis de souris XXL Champ de Bataille",
    category: "Accessoires",
    categorySlug: "accessoires",
    priceEur: 19,
    compareAtEur: null,
    badge: null,
    rating: { stars: 4.7, count: 502 },
    description:
      "90×40 cm de champ de bataille au trait d'encre, surface micro-tissée basse friction et base antidérapante. Couvre le bureau entier — clavier, souris et ambitions comprises.",
    art: { from: "#3d1a1a", to: "#111013", glyph: "陣" },
  },
  {
    id: "p13",
    slug: "figurines-chibi-trio-des-flammes",
    title: "Figurines Chibi — Trio des Flammes",
    category: "Figurines",
    categorySlug: "figurines",
    priceEur: 45,
    compareAtEur: null,
    badge: "new",
    rating: { stars: 4.8, count: 134 },
    description:
      "Trois figurines chibi de 8 cm aux flammes translucides, socles aimantés pour composer la scène. L'entrée parfaite dans la collection — ou le cadeau qui déclenche une passion.",
    art: { from: "#7a2e12", to: "#111013", glyph: "炎" },
  },
  {
    id: "p14",
    slug: "mug-thermoreactif-eveil-du-demon",
    title: "Mug thermoréactif Éveil du Démon",
    category: "Accessoires",
    categorySlug: "accessoires",
    priceEur: 18,
    compareAtEur: 24,
    badge: "sale",
    rating: { stars: 4.6, count: 267 },
    description:
      "Noir au repos, le masque du démon se révèle à la chaleur de la boisson. Céramique 350 ml, impression thermosensible résistante — le rituel du matin devient une transformation.",
    art: { from: "#4a1420", to: "#111013", glyph: "覚" },
  },
  {
    id: "p15",
    slug: "wakizashi-braise",
    title: "Wakizashi Braise — Réplique déco",
    category: "Katanas",
    categorySlug: "katanas",
    priceEur: 89,
    compareAtEur: null,
    badge: null,
    rating: { stars: 4.7, count: 64 },
    description:
      "Lame courte de 60 cm au reflet braise, tsuka tressée rouge et noir, fourreau laqué mat. Le compagnon naturel du Katana Lune Carmin pour un duo mural daishō.",
    art: { from: "#5c2410", to: "#111013", glyph: "焔" },
  },
  {
    id: "p16",
    slug: "support-mural-double-katana",
    title: "Support mural double katana",
    category: "Katanas",
    categorySlug: "katanas",
    priceEur: 29,
    compareAtEur: null,
    badge: null,
    rating: { stars: 4.5, count: 118 },
    description:
      "Support mural deux niveaux en bois sombre, encoches feutrées et fixations invisibles fournies. Expose le daishō comme au dōjō — lame haute, lame basse, respect maximal.",
    art: { from: "#2a2018", to: "#111013", glyph: "架" },
  },
];

export function getBestSellers(): Product[] {
  return [...products].sort((a, b) => b.rating.count - a.rating.count).slice(0, 8);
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

export type SortKey = "pertinence" | "prix-asc" | "prix-desc" | "note" | "nouveaute";

/** Recherche + filtres du catalogue (page Boutique, recherche du header). */
export function searchProducts(options: {
  q?: string;
  cat?: string;
  tri?: SortKey;
}): Product[] {
  const q = options.q?.trim().toLowerCase() ?? "";
  let results = products.filter((p) => {
    if (options.cat && p.categorySlug !== options.cat) return false;
    if (!q) return true;
    return `${p.title} ${p.category} ${p.description}`.toLowerCase().includes(q);
  });

  switch (options.tri) {
    case "prix-asc":
      results = [...results].sort((a, b) => a.priceEur - b.priceEur);
      break;
    case "prix-desc":
      results = [...results].sort((a, b) => b.priceEur - a.priceEur);
      break;
    case "note":
      results = [...results].sort((a, b) => b.rating.stars - a.rating.stars);
      break;
    case "nouveaute":
      results = [...results].sort(
        (a, b) => Number(b.badge === "new") - Number(a.badge === "new"),
      );
      break;
  }
  return results;
}

export function formatPrice(eur: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
  }).format(eur);
}
