-- Migration de contenu réservée à Neon Preview br-purple-snow-aqkge636.
-- Elle conserve les identifiants des produits, leurs variantes et la commande
-- de test historique PD-MROZIFU5-4TKC. Elle ne doit jamais être exécutée sur main.

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM "Product") <> 16 THEN
    RAISE EXCEPTION 'Précondition refusée : 16 produits attendus';
  END IF;
  IF (SELECT COUNT(*) FROM "Order") <> 1
     OR NOT EXISTS (SELECT 1 FROM "Order" WHERE "reference" = 'PD-MROZIFU5-4TKC') THEN
    RAISE EXCEPTION 'Précondition refusée : commande de test inattendue';
  END IF;
  IF (SELECT COUNT(*) FROM "User") <> 0 OR (SELECT COUNT(*) FROM "Review") <> 0 THEN
    RAISE EXCEPTION 'Précondition refusée : données client existantes';
  END IF;
END $$;

WITH mapping("oldSlug", "newSlug", "title", "tagline", "artFrom", "artTo", "artGlyph", "position") AS (
  VALUES
    ('figurines', 'high-tech', 'High-Tech & Électronique', 'Téléphonie, audio et accessoires connectés', '#dfe9e6', '#ffffff', 'HT', 0),
    ('katanas', 'electromenager', 'Électroménager', 'Des équipements utiles au quotidien', '#eef0eb', '#ffffff', 'EL', 1),
    ('accessoires', 'maison-cuisine', 'Maison, Cuisine & Décoration', 'Confort, rangement et idées pour la maison', '#ece7df', '#ffffff', 'MC', 2),
    ('vetements', 'mode-beaute', 'Mode & Beauté', 'Les essentiels pour prendre soin de son style', '#eee3e3', '#ffffff', 'MB', 3)
)
UPDATE "Category" AS c
SET "slug" = m."newSlug", "title" = m."title", "tagline" = m."tagline",
    "artFrom" = m."artFrom", "artTo" = m."artTo", "artGlyph" = m."artGlyph",
    "position" = m."position"
FROM mapping AS m
WHERE c."slug" = m."oldSlug";

INSERT INTO "Category" ("id", "slug", "title", "tagline", "artFrom", "artTo", "artGlyph", "position")
VALUES
  ('content-cat-sport-loisirs', 'sport-loisirs', 'Sport & Plein air', 'Bouger, s''équiper et profiter du dehors', '#e3e9df', '#ffffff', 'SP', 4),
  ('content-cat-auto-moto', 'auto-moto', 'Auto & Moto', 'Accessoires pratiques pour tous vos trajets', '#e5e8ea', '#ffffff', 'AM', 5),
  ('content-cat-bricolage-jardin', 'bricolage-jardin', 'Bricolage & Jardin', 'Outils et équipements pour vos projets', '#e5eadf', '#ffffff', 'BJ', 6),
  ('content-cat-jeux-video', 'jeux-video', 'Jeux vidéo & Consoles', 'Jouer, partager et compléter son installation', '#e6e4ed', '#ffffff', 'JV', 7),
  ('content-cat-jouets-puericulture', 'jouets-puericulture', 'Jouets & Puériculture', 'Grandir, apprendre et s''amuser', '#f0e7dc', '#ffffff', 'JP', 8),
  ('content-cat-livres-papeterie', 'livres-papeterie', 'Livres & Papeterie', 'Lire, écrire et organiser ses idées', '#e8e3dc', '#ffffff', 'LP', 9),
  ('content-cat-epicerie-boissons', 'epicerie-boissons', 'Épicerie & Boissons', 'Une sélection gourmande pour tous les jours', '#eee7d8', '#ffffff', 'EB', 10),
  ('content-cat-animalerie', 'animalerie', 'Animalerie', 'Le nécessaire pour vos compagnons', '#e7e2da', '#ffffff', 'AN', 11),
  ('content-cat-bagagerie-voyage', 'bagagerie-voyage', 'Bagagerie & Voyage', 'Partir bien équipé, près ou loin', '#dfe8e8', '#ffffff', 'BV', 12),
  ('content-cat-sante-hygiene', 'sante-hygiene', 'Santé & Hygiène', 'Bien-être et soins du quotidien', '#e8ece7', '#ffffff', 'SH', 13)
ON CONFLICT ("slug") DO NOTHING;

WITH mapping("oldSlug", "newSlug", "title", "categorySlug", "priceEur", "compareAtEur", "availability", "isNew", "description", "artFrom", "artTo", "artGlyph") AS (
  VALUES
    ('figurine-demon-ecarlate', 'smartphone-5g-128go', 'Smartphone 5G 128 Go', 'high-tech', 299.0, 349.0, 'in_stock', TRUE, 'Un smartphone fluide et équilibré avec écran 6,5 pouces, 128 Go de stockage, double SIM et batterie longue durée.', '#dbe7e5', '#ffffff', '5G'),
    ('hoodie-ronin-noir', 'sweat-capuche-essentiel', 'Sweat à capuche essentiel', 'mode-beaute', 49.0, NULL, 'in_stock', FALSE, 'Un sweat doux en coton mélangé, à la coupe confortable et aux finitions sobres pour le quotidien.', '#e7e4e1', '#ffffff', 'SC'),
    ('katana-lune-carmin', 'robot-aspirateur-connecte', 'Robot aspirateur connecté', 'electromenager', 189.0, 229.0, 'in_stock', FALSE, 'Aspiration méthodique, retour automatique à la base et programmation depuis votre téléphone pour un entretien plus simple.', '#e4e8e5', '#ffffff', 'RA'),
    ('figurine-sabreur-celeste', 'casque-bluetooth-reduction-bruit', 'Casque Bluetooth à réduction de bruit', 'high-tech', 79.0, NULL, 'in_stock', FALSE, 'Un casque sans fil confortable avec réduction de bruit, commandes intégrées et jusqu''à 30 heures d''autonomie.', '#dfe6ea', '#ffffff', 'CB'),
    ('tee-encre-de-combat', 'tshirt-coton-premium', 'T-shirt coton premium', 'mode-beaute', 25.0, NULL, 'in_stock', TRUE, 'Coton doux et résistant, col renforcé et coupe droite facile à associer toute l''année.', '#ebe7e3', '#ffffff', 'TC'),
    ('bague-serment-du-loup', 'coffret-soins-visage', 'Coffret soins du visage', 'sante-hygiene', 34.0, 42.0, 'soldout', FALSE, 'Une routine simple réunissant nettoyant doux, sérum hydratant et crème de jour dans un coffret prêt à offrir.', '#e8ece7', '#ffffff', 'SV'),
    ('poster-toile-shura', 'lampe-bureau-led', 'Lampe de bureau LED', 'maison-cuisine', 39.0, NULL, 'in_stock', FALSE, 'Éclairage réglable, bras orientable et port USB pour travailler ou lire avec une lumière adaptée.', '#eee8df', '#ffffff', 'LB'),
    ('veste-kimono-nuit-doree', 'veste-impermeable-legere', 'Veste imperméable légère', 'mode-beaute', 69.0, 89.0, 'in_stock', FALSE, 'Une veste légère qui protège de la pluie et du vent, avec capuche réglable et poches zippées.', '#e1e8e5', '#ffffff', 'VI'),
    ('lampe-led-torii', 'cafetiere-filtre-programmable', 'Cafetière filtre programmable', 'electromenager', 54.0, NULL, 'in_stock', TRUE, 'Préparez jusqu''à 12 tasses à l''heure choisie grâce au minuteur et au maintien au chaud automatique.', '#ece7df', '#ffffff', 'CF'),
    ('sneakers-ombre-rouge', 'baskets-running-confort', 'Baskets running confort', 'sport-loisirs', 74.0, 94.0, 'in_stock', FALSE, 'Amorti souple, tige respirante et semelle adhérente pour vos sorties régulières et vos journées actives.', '#e3e9df', '#ffffff', 'BR'),
    ('casquette-kanji-brode', 'casque-velo-urbain', 'Casque vélo urbain', 'sport-loisirs', 45.0, NULL, 'in_stock', FALSE, 'Un casque léger avec réglage précis, aérations et éléments réfléchissants pour les trajets quotidiens.', '#e1e8e3', '#ffffff', 'CV'),
    ('tapis-souris-xxl-champ-de-bataille', 'tapis-souris-xxl', 'Tapis de souris XXL', 'high-tech', 19.0, NULL, 'in_stock', FALSE, 'Une grande surface micro-tissée de 90 × 40 cm et une base antidérapante pour organiser tout votre bureau.', '#e2e7ea', '#ffffff', 'TS'),
    ('figurines-chibi-trio-des-flammes', 'jeu-construction-1000-pieces', 'Jeu de construction 1000 pièces', 'jouets-puericulture', 45.0, NULL, 'in_stock', TRUE, 'Un coffret coloré de 1000 pièces compatibles pour imaginer des véhicules, bâtiments et créations libres.', '#f0e7dc', '#ffffff', 'JC'),
    ('mug-thermoreactif-eveil-du-demon', 'mug-isotherme-500ml', 'Mug isotherme 500 ml', 'maison-cuisine', 18.0, 24.0, 'in_stock', FALSE, 'Double paroi, couvercle étanche et format pratique pour garder boissons chaudes ou fraîches plus longtemps.', '#ebe6dd', '#ffffff', 'MI'),
    ('wakizashi-braise', 'perceuse-sans-fil-18v', 'Perceuse sans fil 18 V', 'bricolage-jardin', 89.0, NULL, 'in_stock', FALSE, 'Une perceuse-visseuse polyvalente avec batterie, chargeur, deux vitesses et coffret de rangement.', '#e5eadf', '#ffffff', 'PS'),
    ('support-mural-double-katana', 'sac-cabine-extensible', 'Sac cabine extensible', 'bagagerie-voyage', 59.0, NULL, 'in_stock', FALSE, 'Un sac souple et organisé, compatible cabine, avec ouverture complète, compartiment ordinateur et volume extensible.', '#dfe8e8', '#ffffff', 'SC')
)
UPDATE "Product" AS p
SET "slug" = m."newSlug", "title" = m."title",
    "categoryId" = c."id", "priceEur" = m."priceEur",
    "compareAtEur" = m."compareAtEur", "availability" = m."availability",
    "isNew" = m."isNew", "shortDescription" = m."description",
    "description" = m."description", "seoTitle" = m."title",
    "seoDescription" = m."description", "artFrom" = m."artFrom",
    "artTo" = m."artTo", "artGlyph" = m."artGlyph", "updatedAt" = NOW()
FROM mapping AS m
JOIN "Category" AS c ON c."slug" = m."categorySlug"
WHERE p."slug" = m."oldSlug";

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM "Category") <> 14 OR (SELECT COUNT(*) FROM "Product") <> 16 THEN
    RAISE EXCEPTION 'Postcondition refusée : catalogue incomplet';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM "Product" WHERE "slug" = 'sweat-capuche-essentiel')
     OR NOT EXISTS (SELECT 1 FROM "Order" WHERE "reference" = 'PD-MROZIFU5-4TKC') THEN
    RAISE EXCEPTION 'Postcondition refusée : contenu ou commande manquant';
  END IF;
END $$;
