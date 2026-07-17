# Arbres de dépendances des pages clés

Ces arbres suivent récursivement tous les imports locaux statiques et dynamiques (`./`, `../`, `@/`) observés dans les fichiers. Les imports de paquets externes sont omis. Une mention « déjà listé » signale un nœud partagé dans le même arbre. Les layouts appliqués sont inclus car ils participent au rendu réel de chaque page.

## Dépendances de layouts communes

### Layout racine

- `app/layout.tsx`
  - `app/globals.css`

### Layout vitrine

- `app/(site)/layout.tsx`
  - `lib/cart.tsx`
    - `lib/products.ts`
    - `lib/shipping.ts`
  - `components/Header.tsx`
    - `lib/cart.tsx` (déjà listé)
    - `components/CartDrawer.tsx`
      - `lib/cart.tsx` (déjà listé)
      - `lib/products.ts` (déjà listé)
  - `components/Footer.tsx`

### Layout compte

- `app/(site)/compte/layout.tsx`

### Layout administration

- `app/admin/layout.tsx`
  - `components/admin/AdminNav.tsx`

## 1. `/` — Accueil

Entry: `app/(site)/page.tsx`

Layouts: racine → vitrine.

Branches rendues: les sections sont toujours présentes; leur contenu catalogue/CMS vient de la base. `BestSellers` affiche les produits disponibles renvoyés par le catalogue.

Dependencies:

- `app/(site)/page.tsx`
  - `components/Hero.tsx`
    - `lib/cms.ts`
      - `lib/db.ts`
  - `components/Marquee.tsx`
    - `lib/cms.ts` (déjà listé)
  - `components/BestSellers.tsx`
    - `lib/catalog.ts`
      - `lib/db.ts` (déjà listé)
      - `lib/products.ts`
    - `components/ProductCard.tsx`
      - `components/Stars.tsx`
      - `lib/cart.tsx`
        - `lib/products.ts` (déjà listé)
        - `lib/shipping.ts`
      - `lib/products.ts` (déjà listé)
  - `components/CategoryTiles.tsx`
    - `lib/catalog.ts` (déjà listé)
  - `components/Mission.tsx`
  - `components/Community.tsx`

## 2. `/produits` — Catalogue

Entry: `app/(site)/produits/page.tsx`

Layouts: racine → vitrine.

Branches rendues: résultats en grille lorsque la recherche retourne des produits; sinon état vide « Aucun résultat ». Les paramètres `q`, `cat` et `tri` pilotent le rendu serveur.

Dependencies:

- `app/(site)/produits/page.tsx`
  - `components/CatalogFilters.tsx`
    - `lib/products.ts`
  - `components/ProductCard.tsx`
    - `components/Stars.tsx`
    - `lib/cart.tsx`
      - `lib/products.ts` (déjà listé)
      - `lib/shipping.ts`
    - `lib/products.ts` (déjà listé)
  - `lib/catalog.ts`
    - `lib/db.ts`
    - `lib/products.ts` (déjà listé)
  - `lib/products.ts` (déjà listé)

## 3. `/produits/[slug]` — Fiche produit

Entry: `app/(site)/produits/[slug]/page.tsx`

Layouts: racine → vitrine.

Branches rendues: 404 si absent; badge, prix barré, agrégat d'avis et produits liés uniquement quand les données correspondantes existent; disponibilité et variantes pilotent l'ajout panier.

Dependencies:

- `app/(site)/produits/[slug]/page.tsx`
  - `components/AddToCart.tsx`
    - `lib/cart.tsx`
      - `lib/products.ts`
      - `lib/shipping.ts`
    - `lib/products.ts` (déjà listé)
  - `components/ProductCard.tsx`
    - `components/Stars.tsx`
    - `lib/cart.tsx` (déjà listé)
    - `lib/products.ts` (déjà listé)
  - `components/ReviewsSection.tsx`
    - `components/Stars.tsx` (déjà listé)
  - `components/Stars.tsx` (déjà listé)
  - `components/WishlistButton.tsx`
    - `lib/use-account.ts`
      - `lib/users-server.ts`
        - `lib/db.ts`
    - `lib/users-server.ts` (déjà listé)
  - `lib/catalog.ts`
    - `lib/db.ts` (déjà listé)
    - `lib/products.ts` (déjà listé)
  - `lib/products.ts` (déjà listé)

## 4. `/commande` — Panier et checkout

Entry: `app/(site)/commande/page.tsx`

Layouts: racine → vitrine. Le panier global et son tiroir sont fournis par le layout vitrine.

Branches rendues: écran « Panier vide » sans ligne; sinon checkout. Le coupon valide/invalide, la livraison gratuite, le préremplissage d'un client connecté, les erreurs réseau et le mode paiement démo/externe changent le rendu ou la navigation.

Dependencies:

- `app/(site)/commande/page.tsx`
  - `lib/cart.tsx`
    - `lib/products.ts`
    - `lib/shipping.ts`
  - `lib/shop-config.ts`
    - `lib/db.ts`
    - `lib/shipping.ts` (déjà listé)
  - `lib/orders.ts`
    - `lib/payments.ts`
      - `lib/settings.ts`
        - `lib/db.ts` (déjà listé)
  - `lib/payments.ts` (déjà listé)
  - `lib/products.ts` (déjà listé)
  - `lib/users-server.ts`
    - `lib/db.ts` (déjà listé)

## 5. `/commande/confirmation` — Confirmation

Entry: `app/(site)/commande/confirmation/page.tsx`

Layouts: racine → vitrine.

Branches rendues: la référence provient des paramètres de recherche; un récapitulatif local est affiché seulement si la commande est retrouvée, sinon la confirmation générique et les prochaines étapes restent visibles.

Dependencies:

- `app/(site)/commande/confirmation/page.tsx`
  - `lib/orders.ts`
    - `lib/payments.ts`
      - `lib/settings.ts`
        - `lib/db.ts`
  - `lib/products.ts`

## 6. `/compte` — Aperçu du compte

Entry: `app/(site)/compte/page.tsx`

Layouts: racine → vitrine → compte.

Branches rendues: le layout affiche d'abord un chargement puis redirige les visiteurs non connectés; le prénom est rendu si le compte est chargé et la section « Dernières commandes » seulement si elle contient des éléments.

Dependencies:

- `app/(site)/compte/page.tsx`
  - `components/account/order-meta.ts`
  - `lib/products.ts`
  - `lib/use-account.ts`
    - `lib/users-server.ts`
      - `lib/db.ts`

## 7. `/compte/connexion` — Connexion et inscription

Entry: `app/(site)/compte/connexion/page.tsx`

Layouts: racine → vitrine → compte, branche spéciale connexion sans garde ni navigation compte.

Branches rendues: mode connexion ou inscription; le champ nom et la contrainte de huit caractères n'apparaissent qu'à l'inscription. États de soumission et d'erreur présents.

Dependencies:

- `app/(site)/compte/connexion/page.tsx`

## 8. `/compte/commandes` — Historique des commandes

Entry: `app/(site)/compte/commandes/page.tsx`

Layouts: racine → vitrine → compte.

Branches rendues: chargement, liste ou état vide. Le suivi est affiché uniquement lorsqu'il existe.

Dependencies:

- `app/(site)/compte/commandes/page.tsx`
  - `components/account/order-meta.ts`
  - `lib/products.ts`

## 9. `/admin` — Tableau de bord

Entry: `app/admin/page.tsx`

Layouts: racine → administration.

Branches rendues: valeurs « … » pendant les trois chargements; redirection vers `/admin/login` en cas de 401; compteurs et alertes calculés à partir des réponses, avec tableaux vides en cas d'échec réseau.

Dependencies:

- `app/admin/page.tsx`

## 10. `/admin/produits` — Gestion des produits

Entry: `app/admin/produits/page.tsx`

Layouts: racine → administration.

Branches rendues: chargement initial, redirection connexion sur 401, tableau filtré, marges normales/alertées/absentes, prix comparatif facultatif et état « Aucun produit ne correspond ».

Dependencies:

- `app/admin/produits/page.tsx`
  - `lib/products.ts`
