const categoryBlueprints = [
  ["figurines", "Figurines", "Éditions collector et pièces de vitrine", "鬼"],
  ["streetwear", "Streetwear", "Coupes premium inspirées de l’animation japonaise", "衣"],
  ["decoration", "Décoration", "Ambiances shōnen pour les espaces de vie", "室"],
  ["accessoires", "Accessoires", "Objets du quotidien avec une signature manga", "品"],
  ["gaming", "Gaming", "Équipement de bureau et accessoires de jeu", "遊"],
  ["papeterie", "Papeterie", "Carnets, affiches et fournitures illustrées", "書"],
  ["bijoux", "Bijoux", "Acier, symboles et finitions discrètes", "宝"],
  ["cosplay", "Cosplay", "Pièces d’exposition et accessoires de costume", "装"],
  ["maison", "Maison", "Textiles et objets décoratifs premium", "家"],
  ["collectors", "Collectors", "Coffrets et séries numérotées", "蔵"],
];

export const categories = categoryBlueprints.map(([slug, title, tagline, glyph], position) => ({
  slug,
  title,
  tagline,
  artFrom: position % 2 === 0 ? "#48151f" : "#1c2433",
  artTo: "#09090b",
  artGlyph: glyph,
  position,
}));

const adjectives = [
  "Écarlate",
  "Céleste",
  "Nocturne",
  "Impérial",
  "Spectral",
  "Solaire",
  "Carmin",
  "Onyx",
  "Doré",
  "Shura",
];

const nounsByCategory = {
  figurines: "Gardien",
  streetwear: "Rōnin",
  decoration: "Sanctuaire",
  accessoires: "Talisman",
  gaming: "Arène",
  papeterie: "Chronique",
  bijoux: "Serment",
  cosplay: "Armure",
  maison: "Dojo",
  collectors: "Légende",
};

function variantTitles(slug, index) {
  if (slug === "streetwear") return ["S", "M", "L", "XL"];
  if (slug === "bijoux") return ["Taille 54", "Taille 58", "Taille 62"];
  if (slug === "cosplay") return ["Standard", "Premium"];
  if (slug === "gaming") return ["Compact", "XL"];
  if (slug === "maison") return ["50 × 70 cm", "70 × 100 cm"];
  return index % 3 === 0 ? ["Édition standard", "Édition collector"] : [];
}

export function buildProducts() {
  const products = [];
  for (const category of categories) {
    for (let index = 0; index < 10; index += 1) {
      const number = category.position * 10 + index + 1;
      const adjective = adjectives[index];
      const noun = nounsByCategory[category.slug];
      const priceCents = 1800 + category.position * 650 + index * 375;
      products.push({
        slug: `${category.slug}-${String(index + 1).padStart(2, "0")}`,
        title: `${noun} ${adjective} — Série ${String(number).padStart(3, "0")}`,
        categorySlug: category.slug,
        status: "published",
        priceCents,
        compareAtCents: index % 4 === 0 ? priceCents + 1500 : null,
        availability: index === 9 ? "low" : "in_stock",
        isNew: index >= 7,
        shortDescription: `${category.title} premium, série ${String(number).padStart(3, "0")}.`,
        description: `Création PrivDrop ${noun} ${adjective}, conçue pour une collection cohérente et durable. Finitions soignées, emballage renforcé et contrôle qualité avant expédition.`,
        seoTitle: `${noun} ${adjective} | PrivDrop`,
        seoDescription: `Découvre ${noun} ${adjective}, une référence ${category.title.toLowerCase()} de la collection PrivDrop.`,
        artFrom: category.artFrom,
        artTo: category.artTo,
        artGlyph: category.artGlyph,
        ratingAvg: 4.2 + (index % 7) / 10,
        ratingCount: 12 + number * 3,
        variants: variantTitles(category.slug, index),
        imageUrl: `https://placehold.co/800x1000/111111/d4af37?text=PrivDrop+${String(number).padStart(3, "0")}`,
      });
    }
  }
  return products;
}

export async function seedCatalog(db) {
  for (const category of categories) {
    await db.category.upsert({
      where: { slug: category.slug },
      update: category,
      create: category,
    });
  }
  const categoryRows = await db.category.findMany();
  const categoryIds = new Map(categoryRows.map((category) => [category.slug, category.id]));

  for (const product of buildProducts()) {
    const { categorySlug, variants, imageUrl, ...data } = product;
    const categoryId = categoryIds.get(categorySlug);
    if (!categoryId) throw new Error(`Catégorie absente : ${categorySlug}`);
    const row = await db.product.upsert({
      where: { slug: product.slug },
      update: { ...data, categoryId },
      create: { ...data, categoryId },
    });
    await db.productVariant.deleteMany({ where: { productId: row.id } });
    await db.productImage.deleteMany({ where: { productId: row.id } });
    if (variants.length > 0) {
      await db.productVariant.createMany({
        data: variants.map((title, position) => ({
          productId: row.id,
          title,
          sku: `PD-${product.slug.toUpperCase()}-${position + 1}`,
          priceCents: position === variants.length - 1 && variants.length > 2 ? data.priceCents + 500 : null,
          availability: "in_stock",
          position,
        })),
      });
    }
    await db.productImage.create({
      data: {
        productId: row.id,
        url: imageUrl,
        alt: product.title,
        position: 0,
      },
    });
  }
  return db.product.findMany({ include: { variants: true } });
}
