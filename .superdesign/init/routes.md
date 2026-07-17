# Routes PrivDrop

## Conventions

- Framework : Next.js App Router (`app/`), React 19, TypeScript.
- Le groupe `(site)` ne figure pas dans les URL.
- Les segments entre crochets sont dynamiques.
- Toutes les pages héritent de `app/layout.tsx` et de `app/globals.css`.
- Les pages de la vitrine héritent en plus de `app/(site)/layout.tsx` (panier, en-tête, pied de page).
- Les pages du compte héritent également de `app/(site)/compte/layout.tsx`, sauf que `/compte/connexion` emprunte explicitement la branche sans garde ni sous-navigation.
- Les pages `/admin/*` héritent de `app/admin/layout.tsx`; la connexion admin conserve donc visuellement le shell admin et sa navigation latérale.

## Layouts

| Portée | Fichier | Rendu |
|---|---|---|
| Toutes les routes | `app/layout.tsx` | Élément `html` français, polices Bebas Neue et Inter, corps flex vertical, métadonnées globales. |
| Vitrine `(site)` | `app/(site)/layout.tsx` | `CartProvider`, `Header`, contenu principal flexible et `Footer`. |
| Compte | `app/(site)/compte/layout.tsx` | Garde `/api/auth/me`, redirection vers la connexion et navigation compte; branche connexion sans garde. |
| Administration | `app/admin/layout.tsx` | Shell back-office avec marque, badge ADMIN, `AdminNav` latérale et contenu principal. |

## Pages de la vitrine

| URL | Fichier | Layouts | Résumé du rendu réel |
|---|---|---|---|
| `/` | `app/(site)/page.tsx` | racine → site | Accueil ISR (60 s) : hero CMS, bandeau, meilleures ventes, catégories, mission et communauté. |
| `/produits` | `app/(site)/produits/page.tsx` | racine → site | Catalogue filtrable et triable; grille de cartes ou état « Aucun résultat ». |
| `/produits/[slug]` | `app/(site)/produits/[slug]/page.tsx` | racine → site | Fiche produit, prix/avis, variante et ajout panier, favori, avis et produits liés; `notFound()` si le slug n'existe pas. |
| `/commande` | `app/(site)/commande/page.tsx` | racine → site | Panier vide ou checkout complet : récapitulatif, livraison, coupon, paiement et total. |
| `/commande/confirmation` | `app/(site)/commande/confirmation/page.tsx` | racine → site | Confirmation issue de la référence de commande; étapes de traitement et récapitulatif lorsqu'il est disponible. |
| `/infos/[page]` | `app/(site)/infos/[page]/page.tsx` | racine → site | Page éditoriale parmi CGV, livraison/retours, mentions légales, confidentialité et FAQ; `notFound()` sinon. |

## Pages du compte

| URL | Fichier | Layouts | Résumé du rendu réel |
|---|---|---|---|
| `/compte` | `app/(site)/compte/page.tsx` | racine → site → compte | Aperçu personnalisé, raccourcis et dernières commandes uniquement si elles existent. |
| `/compte/connexion` | `app/(site)/compte/connexion/page.tsx` | racine → site → compte (branche connexion) | Formulaire à onglets connexion/inscription, champ nom uniquement à l'inscription et retour vers `next`. |
| `/compte/commandes` | `app/(site)/compte/commandes/page.tsx` | racine → site → compte | Chargement, état vide ou liste des commandes avec statut, moyen de paiement et total. |
| `/compte/commandes/[ref]` | `app/(site)/compte/commandes/[ref]/page.tsx` | racine → site → compte | Détail d'une commande, ou écran « Commande introuvable ». |
| `/compte/adresses` | `app/(site)/compte/adresses/page.tsx` | racine → site → compte | Carnet d'adresses avec création, modification, défaut et suppression. |
| `/compte/favoris` | `app/(site)/compte/favoris/page.tsx` | racine → site → compte | Grille de favoris ou état vide. |
| `/compte/parametres` | `app/(site)/compte/parametres/page.tsx` | racine → site → compte | Paramètres de profil et mot de passe. |

## Pages d'administration

| URL | Fichier | Layouts | Résumé du rendu réel |
|---|---|---|---|
| `/admin` | `app/admin/page.tsx` | racine → admin | Tableau de bord : commandes, CA, produits, ruptures, marges et intégrations; redirection connexion si session absente. |
| `/admin/login` | `app/admin/login/page.tsx` | racine → admin | Connexion au back-office. |
| `/admin/produits` | `app/admin/produits/page.tsx` | racine → admin | Tableau filtrable des produits; chargement, liste ou état sans résultat. |
| `/admin/produits/[id]` | `app/admin/produits/[id]/page.tsx` | racine → admin | Création (`id=nouveau`) ou édition détaillée d'un produit, variantes et sourcing. |
| `/admin/commandes` | `app/admin/commandes/page.tsx` | racine → admin | Liste et gestion des commandes, avec états de chargement et d'authentification. |
| `/admin/clients` | `app/admin/clients/page.tsx` | racine → admin | Liste des clients et données de relation client. |
| `/admin/promotions` | `app/admin/promotions/page.tsx` | racine → admin | Gestion des coupons et promotions. |
| `/admin/fournisseurs` | `app/admin/fournisseurs/page.tsx` | racine → admin | Gestion des fournisseurs et synchronisations. |
| `/admin/import` | `app/admin/import/page.tsx` | racine → admin | Import manuel/assisté d'un produit, puis écran de succès. |
| `/admin/contenu` | `app/admin/contenu/page.tsx` | racine → admin | Édition des contenus de la vitrine. |
| `/admin/integrations` | `app/admin/integrations/page.tsx` | racine → admin | Configuration des intégrations API sans afficher les secrets enregistrés. |
| `/admin/parametres` | `app/admin/parametres/page.tsx` | racine → admin | Paramètres généraux de la boutique. |
| `/admin/equipe` | `app/admin/equipe/page.tsx` | racine → admin | Gestion des administrateurs et rôles. |
| `/admin/activite` | `app/admin/activite/page.tsx` | racine → admin | Journal d'activité du back-office. |

## Route handlers API

Les handlers API n'utilisent pas les layouts React.

| URL | Méthodes | Fichier |
|---|---|---|
| `/api/account/addresses` | POST, PUT, DELETE | `app/api/account/addresses/route.ts` |
| `/api/account/orders` | GET | `app/api/account/orders/route.ts` |
| `/api/account/profile` | PATCH | `app/api/account/profile/route.ts` |
| `/api/account/returns` | POST | `app/api/account/returns/route.ts` |
| `/api/account/wishlist` | POST | `app/api/account/wishlist/route.ts` |
| `/api/admin/admins` | GET, POST, PUT | `app/api/admin/admins/route.ts` |
| `/api/admin/audit` | GET | `app/api/admin/audit/route.ts` |
| `/api/admin/cms` | GET, PUT | `app/api/admin/cms/route.ts` |
| `/api/admin/coupons` | GET, POST, PUT | `app/api/admin/coupons/route.ts` |
| `/api/admin/customers` | GET | `app/api/admin/customers/route.ts` |
| `/api/admin/import` | POST | `app/api/admin/import/route.ts` |
| `/api/admin/import/auto` | POST | `app/api/admin/import/auto/route.ts` |
| `/api/admin/import/fetch` | POST | `app/api/admin/import/fetch/route.ts` |
| `/api/admin/login` | POST, DELETE | `app/api/admin/login/route.ts` |
| `/api/admin/orders` | GET, PATCH | `app/api/admin/orders/route.ts` |
| `/api/admin/products` | GET, POST | `app/api/admin/products/route.ts` |
| `/api/admin/products/[id]` | GET, PUT, DELETE | `app/api/admin/products/[id]/route.ts` |
| `/api/admin/products/[id]/sourcing` | GET, PUT, DELETE | `app/api/admin/products/[id]/sourcing/route.ts` |
| `/api/admin/returns` | PATCH | `app/api/admin/returns/route.ts` |
| `/api/admin/settings` | GET, PUT | `app/api/admin/settings/route.ts` |
| `/api/admin/shop-config` | GET, PUT | `app/api/admin/shop-config/route.ts` |
| `/api/admin/suppliers` | GET, POST, PUT | `app/api/admin/suppliers/route.ts` |
| `/api/admin/sync` | POST | `app/api/admin/sync/route.ts` |
| `/api/auth/login` | POST, DELETE | `app/api/auth/login/route.ts` |
| `/api/auth/me` | GET | `app/api/auth/me/route.ts` |
| `/api/auth/register` | POST | `app/api/auth/register/route.ts` |
| `/api/checkout` | POST | `app/api/checkout/route.ts` |
| `/api/coupons/validate` | POST | `app/api/coupons/validate/route.ts` |
| `/api/cron/sync-suppliers` | POST | `app/api/cron/sync-suppliers/route.ts` |
| `/api/products` | GET | `app/api/products/route.ts` |
| `/api/reviews` | GET, POST | `app/api/reviews/route.ts` |
| `/api/shop-config` | GET | `app/api/shop-config/route.ts` |
| `/api/webhooks/cinetpay` | POST | `app/api/webhooks/cinetpay/route.ts` |
| `/api/webhooks/stripe` | POST | `app/api/webhooks/stripe/route.ts` |

## Routes spéciales Next.js

| URL | Fichier | Rôle |
|---|---|---|
| `/robots.txt` | `app/robots.ts` | Directives d'indexation. |
| `/sitemap.xml` | `app/sitemap.ts` | Sitemap généré. |
| `/favicon.ico` | `app/favicon.ico` | Icône du site. |
