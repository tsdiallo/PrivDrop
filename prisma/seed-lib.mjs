// Catalogue initial PrivDrop. Les enregistrements existants sont préservés.

const categories = [
  { slug: "figurines", title: "Figurines", tagline: "Éditions collector et pièces de vitrine", artFrom: "#3b0d15", artTo: "#0a0a0a", artGlyph: "鬼", position: 0 },
  { slug: "vetements", title: "Vêtements", tagline: "Streetwear inspiré du Japon féodal", artFrom: "#1d1b2e", artTo: "#0a0a0a", artGlyph: "侍", position: 1 },
  { slug: "katanas", title: "Katanas", tagline: "Répliques décoratives forgées pour l'affichage", artFrom: "#2e2410", artTo: "#0a0a0a", artGlyph: "刀", position: 2 },
  { slug: "accessoires", title: "Accessoires", tagline: "Le détail qui complète la panoplie", artFrom: "#0f2320", artTo: "#0a0a0a", artGlyph: "炎", position: 3 },
];

const products = [
  { slug: "figurine-demon-ecarlate", title: "Figurine Démon Écarlate — 24 cm", cat: "figurines", priceEur: 79, compareAtEur: 99, isNew: false, availability: "in_stock", ratingAvg: 4.8, ratingCount: 214, artFrom: "#7f1d1d", artTo: "#111013", artGlyph: "鬼", description: "Sculptée dans un PVC dense de 24 cm, la Figurine Démon Écarlate capture l'instant où le masque se fend. Peinture appliquée à la main, socle effet lave et regard qui suit la lumière : une pièce de vitrine, pas un jouet." },
  { slug: "hoodie-ronin-noir", title: "Hoodie Rōnin — Broderie or", cat: "vetements", priceEur: 59, compareAtEur: null, isNew: true, availability: "in_stock", ratingAvg: 4.7, ratingCount: 156, artFrom: "#27272a", artTo: "#111013", artGlyph: "浪", description: "Molleton lourd 400 g/m², coupe oversize et broderie or au fil métallisé sur la poitrine. Le hoodie Rōnin se porte comme une armure d'entraînement : discret de loin, redoutable de près.", variants: ["S", "M", "L", "XL"] },
  { slug: "katana-lune-carmin", title: "Katana Lune Carmin — Réplique déco", cat: "katanas", priceEur: 129, compareAtEur: 159, isNew: false, availability: "in_stock", ratingAvg: 4.9, ratingCount: 98, artFrom: "#4c1d24", artTo: "#111013", artGlyph: "月", description: "Réplique décorative non affûtée de 100 cm, lame acier inox à reflet carmin, tsuba gravée à la lune et fourreau laqué noir. Livrée avec son support de présentation en bois sombre." },
  { slug: "figurine-sabreur-celeste", title: "Figurine Sabreur Céleste — 18 cm", cat: "figurines", priceEur: 64, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 4.6, ratingCount: 87, artFrom: "#1e3a5f", artTo: "#111013", artGlyph: "天", description: "18 cm de tension avant la frappe : cape figée en plein vent, lame translucide bleu ciel et socle nuage. Le Sabreur Céleste apporte la contre-note froide à toute collection dominée par le rouge." },
  { slug: "tee-encre-de-combat", title: "T-shirt Encre de Combat", cat: "vetements", priceEur: 29, compareAtEur: null, isNew: true, availability: "in_stock", ratingAvg: 4.5, ratingCount: 312, artFrom: "#18181b", artTo: "#111013", artGlyph: "墨", description: "Coton peigné 220 g/m², sérigraphie encre de Chine grand format dans le dos et kanji discret au cœur. Coupe droite, col renforcé : le t-shirt qui survit aux entraînements comme aux lavages.", variants: ["S", "M", "L", "XL"] },
  { slug: "bague-serment-du-loup", title: "Bague Serment du Loup — Acier", cat: "accessoires", priceEur: 24, compareAtEur: 34, isNew: false, availability: "soldout", ratingAvg: 4.8, ratingCount: 421, artFrom: "#3f3f46", artTo: "#111013", artGlyph: "狼", description: "Acier inoxydable brossé, tête de loup gravée en creux et intérieur poli miroir. La bague Serment du Loup se transmet plus qu'elle ne s'achète — d'où les ruptures régulières." },
  { slug: "poster-toile-shura", title: "Toile murale Shura — 60×90", cat: "accessoires", priceEur: 39, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 4.4, ratingCount: 143, artFrom: "#581c1c", artTo: "#111013", artGlyph: "修", description: "Impression sur toile tendue 60×90 cm, encres pigmentaires résistantes aux UV. La scène Shura — duel sous la pluie rouge — transforme n'importe quel mur en page de manga grand format." },
  { slug: "veste-kimono-nuit-doree", title: "Veste kimono Nuit Dorée", cat: "vetements", priceEur: 89, compareAtEur: 109, isNew: false, availability: "in_stock", ratingAvg: 4.7, ratingCount: 76, artFrom: "#713f12", artTo: "#111013", artGlyph: "夜", description: "Veste kimono légère à motif nuit dorée tissé jacquard, ceinture assortie et doublure satinée. Se porte ouverte sur un t-shirt noir ou fermée en pièce forte — dans les deux cas, on ne voit qu'elle.", variants: ["S/M", "L/XL"] },
  { slug: "lampe-led-torii", title: "Lampe LED Torii — Néon 2D", cat: "accessoires", priceEur: 34, compareAtEur: null, isNew: true, availability: "in_stock", ratingAvg: 4.6, ratingCount: 189, artFrom: "#8a1c1c", artTo: "#111013", artGlyph: "門", description: "Portique torii en néon LED 2D, halo rouge sang réglable en intensité, alimentation USB. Posée sur un bureau ou une étagère, elle installe l'ambiance sanctuaire en un interrupteur." },
  { slug: "sneakers-ombre-rouge", title: "Sneakers Ombre Rouge", cat: "vetements", priceEur: 74, compareAtEur: 94, isNew: false, availability: "in_stock", ratingAvg: 4.5, ratingCount: 231, artFrom: "#1c1c22", artTo: "#111013", artGlyph: "影", description: "Silhouette montante noir mat, semelle crantée et lacets rouges tressés façon sageo. Empiècement réfléchissant au talon : visibles la nuit, insaisissables le jour.", variants: ["39", "40", "41", "42", "43", "44"] },
  { slug: "casquette-kanji-brode", title: "Casquette Kanji Brodé", cat: "vetements", priceEur: 22, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 4.3, ratingCount: 178, artFrom: "#26221a", artTo: "#111013", artGlyph: "戦", description: "Casquette structurée six panneaux, kanji « combat » brodé ton or sur noir profond, boucle métal réglable. La touche finale d'une tenue qui ne crie pas mais s'impose." },
  { slug: "tapis-souris-xxl-champ-de-bataille", title: "Tapis de souris XXL Champ de Bataille", cat: "accessoires", priceEur: 19, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 4.7, ratingCount: 502, artFrom: "#3d1a1a", artTo: "#111013", artGlyph: "陣", description: "90×40 cm de champ de bataille au trait d'encre, surface micro-tissée basse friction et base antidérapante. Couvre le bureau entier — clavier, souris et ambitions comprises." },
  { slug: "figurines-chibi-trio-des-flammes", title: "Figurines Chibi — Trio des Flammes", cat: "figurines", priceEur: 45, compareAtEur: null, isNew: true, availability: "in_stock", ratingAvg: 4.8, ratingCount: 134, artFrom: "#7a2e12", artTo: "#111013", artGlyph: "炎", description: "Trois figurines chibi de 8 cm aux flammes translucides, socles aimantés pour composer la scène. L'entrée parfaite dans la collection — ou le cadeau qui déclenche une passion." },
  { slug: "mug-thermoreactif-eveil-du-demon", title: "Mug thermoréactif Éveil du Démon", cat: "accessoires", priceEur: 18, compareAtEur: 24, isNew: false, availability: "in_stock", ratingAvg: 4.6, ratingCount: 267, artFrom: "#4a1420", artTo: "#111013", artGlyph: "覚", description: "Noir au repos, le masque du démon se révèle à la chaleur de la boisson. Céramique 350 ml, impression thermosensible résistante — le rituel du matin devient une transformation." },
  { slug: "wakizashi-braise", title: "Wakizashi Braise — Réplique déco", cat: "katanas", priceEur: 89, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 4.7, ratingCount: 64, artFrom: "#5c2410", artTo: "#111013", artGlyph: "焔", description: "Lame courte de 60 cm au reflet braise, tsuka tressée rouge et noir, fourreau laqué mat. Le compagnon naturel du Katana Lune Carmin pour un duo mural daishō." },
  { slug: "support-mural-double-katana", title: "Support mural double katana", cat: "katanas", priceEur: 29, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 4.5, ratingCount: 118, artFrom: "#2a2018", artTo: "#111013", artGlyph: "架", description: "Support mural deux niveaux en bois sombre, encoches feutrées et fixations invisibles fournies. Expose le daishō comme au dōjō — lame haute, lame basse, respect maximal." },
];

export function missingVariantTitles(existingTitles, desiredTitles) {
  const existing = new Set(existingTitles);
  const selected = new Set();

  return desiredTitles.filter((title) => {
    if (existing.has(title) || selected.has(title)) return false;
    selected.add(title);
    return true;
  });
}

export async function seedCatalog(db, { includeDemoRatings = false } = {}) {
  for (const category of categories) {
    await db.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
  }

  const categoryRows = await db.category.findMany({
    where: { slug: { in: categories.map(({ slug }) => slug) } },
  });
  const categoryIds = Object.fromEntries(
    categoryRows.map(({ slug, id }) => [slug, id]),
  );

  for (const product of products) {
    const { cat, variants = [], ratingAvg, ratingCount, ...data } = product;
    const categoryId = categoryIds[cat];
    if (!categoryId) throw new Error(`Catégorie de seed introuvable : ${cat}`);

    const row = await db.product.upsert({
      where: { slug: product.slug },
      update: {},
      create: {
        ...data,
        categoryId,
        ratingAvg: includeDemoRatings ? ratingAvg : 0,
        ratingCount: includeDemoRatings ? ratingCount : 0,
      },
    });

    if (variants.length === 0) continue;
    const existingVariants = await db.productVariant.findMany({
      where: { productId: row.id },
      select: { title: true },
    });
    const missing = missingVariantTitles(
      existingVariants.map(({ title }) => title),
      variants,
    );
    if (missing.length === 0) continue;

    const positions = new Map(variants.map((title, position) => [title, position]));
    await db.productVariant.createMany({
      data: missing.map((title) => ({
        productId: row.id,
        title,
        position: positions.get(title) ?? 0,
      })),
    });
  }

  return {
    categories: categories.length,
    products: products.length,
    demoRatings: includeDemoRatings,
  };
}
