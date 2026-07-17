// Catalogue initial PrivDrop. Les enregistrements existants sont préservés.

const categories = [
  { slug: "high-tech", title: "High-Tech & Électronique", tagline: "Téléphonie, audio et accessoires connectés", artFrom: "#dfe9e6", artTo: "#ffffff", artGlyph: "HT", position: 0 },
  { slug: "electromenager", title: "Électroménager", tagline: "Des équipements utiles au quotidien", artFrom: "#eef0eb", artTo: "#ffffff", artGlyph: "EL", position: 1 },
  { slug: "maison-cuisine", title: "Maison, Cuisine & Décoration", tagline: "Confort, rangement et idées pour la maison", artFrom: "#ece7df", artTo: "#ffffff", artGlyph: "MC", position: 2 },
  { slug: "mode-beaute", title: "Mode & Beauté", tagline: "Les essentiels pour prendre soin de son style", artFrom: "#eee3e3", artTo: "#ffffff", artGlyph: "MB", position: 3 },
  { slug: "sport-loisirs", title: "Sport & Plein air", tagline: "Bouger, s'équiper et profiter du dehors", artFrom: "#e3e9df", artTo: "#ffffff", artGlyph: "SP", position: 4 },
  { slug: "auto-moto", title: "Auto & Moto", tagline: "Accessoires pratiques pour tous vos trajets", artFrom: "#e5e8ea", artTo: "#ffffff", artGlyph: "AM", position: 5 },
  { slug: "bricolage-jardin", title: "Bricolage & Jardin", tagline: "Outils et équipements pour vos projets", artFrom: "#e5eadf", artTo: "#ffffff", artGlyph: "BJ", position: 6 },
  { slug: "jeux-video", title: "Jeux vidéo & Consoles", tagline: "Jouer, partager et compléter son installation", artFrom: "#e6e4ed", artTo: "#ffffff", artGlyph: "JV", position: 7 },
  { slug: "jouets-puericulture", title: "Jouets & Puériculture", tagline: "Grandir, apprendre et s'amuser", artFrom: "#f0e7dc", artTo: "#ffffff", artGlyph: "JP", position: 8 },
  { slug: "livres-papeterie", title: "Livres & Papeterie", tagline: "Lire, écrire et organiser ses idées", artFrom: "#e8e3dc", artTo: "#ffffff", artGlyph: "LP", position: 9 },
  { slug: "epicerie-boissons", title: "Épicerie & Boissons", tagline: "Une sélection gourmande pour tous les jours", artFrom: "#eee7d8", artTo: "#ffffff", artGlyph: "EB", position: 10 },
  { slug: "animalerie", title: "Animalerie", tagline: "Le nécessaire pour vos compagnons", artFrom: "#e7e2da", artTo: "#ffffff", artGlyph: "AN", position: 11 },
  { slug: "bagagerie-voyage", title: "Bagagerie & Voyage", tagline: "Partir bien équipé, près ou loin", artFrom: "#dfe8e8", artTo: "#ffffff", artGlyph: "BV", position: 12 },
  { slug: "sante-hygiene", title: "Santé & Hygiène", tagline: "Bien-être et soins du quotidien", artFrom: "#e8ece7", artTo: "#ffffff", artGlyph: "SH", position: 13 },
];

const products = [
  { slug: "smartphone-5g-128go", title: "Smartphone 5G 128 Go", cat: "high-tech", priceEur: 299, compareAtEur: 349, isNew: true, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#dbe7e5", artTo: "#ffffff", artGlyph: "5G", description: "Un smartphone fluide et équilibré avec écran 6,5 pouces, 128 Go de stockage, double SIM et batterie longue durée." },
  { slug: "sweat-capuche-essentiel", title: "Sweat à capuche essentiel", cat: "mode-beaute", priceEur: 49, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#e7e4e1", artTo: "#ffffff", artGlyph: "SC", description: "Un sweat doux en coton mélangé, à la coupe confortable et aux finitions sobres pour le quotidien.", variants: ["S", "M", "L", "XL"] },
  { slug: "robot-aspirateur-connecte", title: "Robot aspirateur connecté", cat: "electromenager", priceEur: 189, compareAtEur: 229, isNew: false, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#e4e8e5", artTo: "#ffffff", artGlyph: "RA", description: "Aspiration méthodique, retour automatique à la base et programmation depuis votre téléphone pour un entretien plus simple." },
  { slug: "casque-bluetooth-reduction-bruit", title: "Casque Bluetooth à réduction de bruit", cat: "high-tech", priceEur: 79, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#dfe6ea", artTo: "#ffffff", artGlyph: "CB", description: "Un casque sans fil confortable avec réduction de bruit, commandes intégrées et jusqu'à 30 heures d'autonomie." },
  { slug: "tshirt-coton-premium", title: "T-shirt coton premium", cat: "mode-beaute", priceEur: 25, compareAtEur: null, isNew: true, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#ebe7e3", artTo: "#ffffff", artGlyph: "TC", description: "Coton doux et résistant, col renforcé et coupe droite facile à associer toute l'année.", variants: ["S", "M", "L", "XL"] },
  { slug: "coffret-soins-visage", title: "Coffret soins du visage", cat: "sante-hygiene", priceEur: 34, compareAtEur: 42, isNew: false, availability: "soldout", ratingAvg: 0, ratingCount: 0, artFrom: "#e8ece7", artTo: "#ffffff", artGlyph: "SV", description: "Une routine simple réunissant nettoyant doux, sérum hydratant et crème de jour dans un coffret prêt à offrir." },
  { slug: "lampe-bureau-led", title: "Lampe de bureau LED", cat: "maison-cuisine", priceEur: 39, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#eee8df", artTo: "#ffffff", artGlyph: "LB", description: "Éclairage réglable, bras orientable et port USB pour travailler ou lire avec une lumière adaptée." },
  { slug: "veste-impermeable-legere", title: "Veste imperméable légère", cat: "mode-beaute", priceEur: 69, compareAtEur: 89, isNew: false, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#e1e8e5", artTo: "#ffffff", artGlyph: "VI", description: "Une veste légère qui protège de la pluie et du vent, avec capuche réglable et poches zippées.", variants: ["S/M", "L/XL"] },
  { slug: "cafetiere-filtre-programmable", title: "Cafetière filtre programmable", cat: "electromenager", priceEur: 54, compareAtEur: null, isNew: true, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#ece7df", artTo: "#ffffff", artGlyph: "CF", description: "Préparez jusqu'à 12 tasses à l'heure choisie grâce au minuteur et au maintien au chaud automatique." },
  { slug: "baskets-running-confort", title: "Baskets running confort", cat: "sport-loisirs", priceEur: 74, compareAtEur: 94, isNew: false, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#e3e9df", artTo: "#ffffff", artGlyph: "BR", description: "Amorti souple, tige respirante et semelle adhérente pour vos sorties régulières et vos journées actives.", variants: ["39", "40", "41", "42", "43", "44"] },
  { slug: "casque-velo-urbain", title: "Casque vélo urbain", cat: "sport-loisirs", priceEur: 45, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#e1e8e3", artTo: "#ffffff", artGlyph: "CV", description: "Un casque léger avec réglage précis, aérations et éléments réfléchissants pour les trajets quotidiens." },
  { slug: "tapis-souris-xxl", title: "Tapis de souris XXL", cat: "high-tech", priceEur: 19, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#e2e7ea", artTo: "#ffffff", artGlyph: "TS", description: "Une grande surface micro-tissée de 90 × 40 cm et une base antidérapante pour organiser tout votre bureau." },
  { slug: "jeu-construction-1000-pieces", title: "Jeu de construction 1000 pièces", cat: "jouets-puericulture", priceEur: 45, compareAtEur: null, isNew: true, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#f0e7dc", artTo: "#ffffff", artGlyph: "JC", description: "Un coffret coloré de 1000 pièces compatibles pour imaginer des véhicules, bâtiments et créations libres." },
  { slug: "mug-isotherme-500ml", title: "Mug isotherme 500 ml", cat: "maison-cuisine", priceEur: 18, compareAtEur: 24, isNew: false, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#ebe6dd", artTo: "#ffffff", artGlyph: "MI", description: "Double paroi, couvercle étanche et format pratique pour garder boissons chaudes ou fraîches plus longtemps." },
  { slug: "perceuse-sans-fil-18v", title: "Perceuse sans fil 18 V", cat: "bricolage-jardin", priceEur: 89, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#e5eadf", artTo: "#ffffff", artGlyph: "PS", description: "Une perceuse-visseuse polyvalente avec batterie, chargeur, deux vitesses et coffret de rangement." },
  { slug: "sac-cabine-extensible", title: "Sac cabine extensible", cat: "bagagerie-voyage", priceEur: 59, compareAtEur: null, isNew: false, availability: "in_stock", ratingAvg: 0, ratingCount: 0, artFrom: "#dfe8e8", artTo: "#ffffff", artGlyph: "SC", description: "Un sac souple et organisé, compatible cabine, avec ouverture complète, compartiment ordinateur et volume extensible." },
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
