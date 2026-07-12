# PrivDrop V2 — Audit, roadmap et architecture cible

> Rôle : lead developer + product designer + architecte admin e-commerce.
> Objectif : transformer l'existant en boutique dropshipping administrable et
> exploitable en production, sans refonte gratuite.

---

## Phase 1 — Audit de l'existant

### 1.1 Inventaire factuel

**Stack** : Next.js 16 (App Router, Turbopack), React 19, TypeScript strict,
Tailwind CSS v4. Aucune base de données : persistance en fichiers JSON
(`data/*.json`, hors git). Aucune dépendance superflue (3 deps runtime).

**Routes boutique** (groupe `(site)`, header/footer/panier partagés) :

| Route | Contenu |
|---|---|
| `/` | Home conversion : hero, marquee, best sellers, collections, mission, club VIP |
| `/produits` | Catalogue : recherche `?q=`, filtre catégorie `?cat=`, tri `?tri=` (prix, notes, nouveautés) |
| `/produits/[slug]` | Fiche produit : galerie placeholder, étoiles, favoris ♥, panier, réassurance, avis clients, produits liés |
| `/commande` | Checkout : récap, formulaire livraison (pré-rempli si connecté), choix paiement |
| `/commande/confirmation` | Confirmation avec étapes à venir |
| `/compte/*` | Espace client : connexion/inscription, aperçu, commandes + détail (timeline, tracking 17TRACK, rachat), adresses, favoris, paramètres |

**Back office** (`/admin`, coquille dédiée, auth cookie httpOnly) :
tableau de bord (commandes, CA encaissé, catalogue, intégrations),
produits (lecture seule), commandes (statuts + n° de suivi),
**Intégrations API** (magasin de clés serveur masquées : Stripe, CinetPay,
PayPal, CJ, AliExpress/DSers, Zendrop, Klaviyo, pixels, 17TRACK).

**APIs** : `checkout` (prix relus serveur), `webhooks/stripe` (signature HMAC
vérifiée) et `webhooks/cinetpay` (statut revérifié auprès de l'API, aucune
rétrogradation), `auth/*` (scrypt + sessions 30 j), `account/*` (profil,
adresses, wishlist, commandes), `reviews` (achat vérifié), `admin/*`.

**Couche métier** (`lib/`, ~1 300 lignes) : `products.ts` (catalogue **en dur**,
16 produits), `cart.tsx` (panier localStorage), `payments.ts` (abstraction
Stripe/CinetPay/démo), `orders-server.ts`, `users-server.ts`,
`reviews-server.ts`, `settings.ts` (clés API), `admin-auth.ts`, `shipping.ts`.

### 1.2 Ce qui est bon (à conserver tel quel)

- **Le découpage** `(site)` / `admin` / `api` et la séparation composants ↔
  services `lib/*-server.ts` : c'est déjà la bonne forme, on la garde.
- **La sécurité des flux d'argent** : prix toujours relus côté serveur,
  webhooks = seule source de vérité du paiement, signatures vérifiées,
  garde anti-rétrogradation. À ne pas toucher.
- **L'abstraction paiement** avec mode démo sans clés : parfaite pour le
  développement et les tests.
- **Le magasin de clés API** du back office (valeurs masquées, priorité sur
  les variables d'env) : les intégrations fournisseurs s'y brancheront.
- **Les comptes clients** (scrypt, sessions httpOnly, commandes invité
  rattachées par e-mail) et l'espace client complet.
- **Le design system** boutique (noir/rouge/or, mobile-first, Bebas + Inter).

### 1.3 Ce qui manque (bloquants dropshipping)

| Manque | Impact |
|---|---|
| **Catalogue en dur dans le code** | Bloquant n°1 : ajouter un produit = commit + déploiement |
| Variantes produit | Impossible de vendre tailles/couleurs |
| Prix d'achat, coût livraison, marge | Aucun contrôle de rentabilité |
| Fournisseurs & mapping produit↔fournisseur | Cœur du dropshipping absent |
| Import depuis URL fournisseur | Ajout produit lent |
| Coupons / promotions | Levier marketing absent |
| CMS (bannières, FAQ, pages légales) | Pages légales inexistantes = non conforme |
| Paramètres boutique (devise, frais, seuils) | En dur dans `shipping.ts` |
| Retours / remboursements | Politique 30 j annoncée mais non outillée |
| E-mails transactionnels | Aucune confirmation envoyée |
| Multi-admin, rôles, audit log | Un seul mot de passe partagé, zéro traçabilité |
| Export CSV, filtres commandes, actions groupées | Admin non scalable en volume |
| SEO technique (sitemap, schema.org, breadcrumbs) | Acquisition organique pénalisée |

### 1.4 Ce qui pose problème (dette à refactorer)

1. **Stores JSON** (`data/*.json`) : aucune transaction, écriture concurrente
   dangereuse (lecture-modification-écriture non atomique), pas de requêtes,
   incompatible serverless/multi-instance. Acceptable en démo, pas en prod.
2. **Étoiles produit** : notes seed en dur dans le catalogue, déconnectées
   des vrais avis → incohérence visible dès les premiers avis réels.
3. **Panier localStorage seul** : non fusionné au compte, perdu en changeant
   d'appareil (acceptable court terme, à migrer serveur ensuite).
4. **Admin `produits` en lecture seule** et dashboard sans période/graphes.
5. **Résilience des conteneurs de dev** : tout l'état hors git est volatil —
   raison de plus pour une base migrée par fichiers versionnés.

---

## Infos manquantes → hypothèses posées (à valider)

| Question | Hypothèse retenue |
|---|---|
| Hébergement cible ? | VPS Node (ou conteneur) ; la base choisie doit aussi marcher sur Vercel |
| Base de données ? | **SQLite via Prisma** (fichier local, zéro infra) → bascule Postgres en changeant `datasource` quand l'hébergement sera choisi |
| Accès API officiels AliExpress/CJ ? | Pas encore de clés → import **semi-automatique** (coller l'URL + assistant), champs prêts pour la sync API réelle |
| Devise / TVA ? | EUR de base, prix TTC, champ TVA simple dans Paramètres ; multi-devise en V3 |
| E-mails ? | SMTP générique configurable (compatible Resend/Brevo) via Intégrations API |
| Nombre d'admins ? | 1 aujourd'hui — schéma Role/Permission posé dès la migration |

---

## Phase 2 — Plan d'évolution

### Quick wins (inclus en Phase A)
- Étoiles catalogue reliées aux avis réels (agrégat calculé).
- `robots.txt` + `sitemap.xml` + metadata OpenGraph.
- Pages légales générées (CGV, retours, confidentialité, mentions) via CMS.

### Roadmap par phases

**Phase A — Fondation données (refactor clé)**
Prisma + SQLite ; migration des stores JSON → tables (Users, Orders, Reviews,
Settings…) ; **catalogue en base** (Product, Variant, Category, Image) avec
seed des 16 produits actuels ; les composants boutique ne changent pas (même
interface d'accès, désormais async). CRUD produits complet dans l'admin
(création, édition, variantes, statut brouillon/publié/archivé, SEO).

**Phase B — Cœur dropshipping**
Fournisseurs (fiche, fiabilité, notes, statut), SupplierProductLink (URL
source, SKU, coût produit + livraison, délai, MOQ, mapping variantes),
calcul de marge automatique + **règle de markup** configurable + **alertes
marge faible**, import semi-automatique depuis URL, historique des
modifications critiques (AuditLog).

**Phase C — Opérations**
Commandes : filtres, recherche, export CSV, actions groupées, notes internes,
retours/remboursements (ReturnRequest/Refund). Clients : liste, profil,
total dépensé, segmentation simple. E-mails transactionnels (confirmation,
expédition avec tracking).

**Phase D — Marketing & contenu**
Coupons (fixe, %, par catégorie, période, min. panier) branchés au checkout ;
CMS : bannières home, FAQ, pages info, messages de réassurance ; Paramètres
boutique (devise, TVA, pays livrés, frais/seuil livraison offerte, délais
affichés, branding).

**Phase E — Qualité & scale**
AdminUser multi-comptes + rôles (owner/manager/support), audit log sur toutes
les actions admin, SEO complet (schema.org Product/Breadcrumb, breadcrumbs
UI), light/dark mode admin, pagination/perf listes, QA complète.

---

## Phase 3 — Architecture cible

### Stack (inchangée + 2 ajouts)
Next.js 16 / React 19 / TS / Tailwind v4 + **Prisma (SQLite → Postgres)** +
**Zod** (validation stricte de toutes les entrées API).

### Arborescence cible

```
app/
  (site)/          # boutique (existant, inchangé)
  admin/           # + produits/[id], fournisseurs, import, clients,
                   #   promotions, contenu, parametres, activite
  api/
    admin/         # + products, suppliers, import, customers, coupons,
                   #   cms, shop-settings, audit
    …              # existants inchangés
lib/
  db.ts            # client Prisma singleton
  services/        # catalog, pricing, suppliers, orders, customers,
                   #   promotions, cms, shop-settings, audit, mailer
  validation/      # schémas zod partagés API/formulaires
prisma/
  schema.prisma    # source de vérité des modèles
  seed.ts          # catalogue actuel + réglages par défaut
```

### Modèle de données (Prisma)

Entités : `AdminUser`, `Role` (enum + permissions), `User`, `Address`,
`Category`, `Product` (statut, SEO, descriptions, prix vente/compare-at),
`ProductVariant` (options, SKU, prix, pseudo-stock, disponibilité),
`ProductImage`, `Supplier` (type, délais, fiabilité, notation, statut),
`SupplierProductLink` (URL, SKU fournisseur, coûts, délai, MOQ, mapping
variantes JSON, dernier sync), `PriceRule` (markup global/catégorie/produit,
marge minimale), `Order`/`OrderItem` (snapshot titre+prix+coût à l'achat →
marge réelle par commande), `Shipment`/tracking, `Coupon`, `Payment`,
`Refund`, `ReturnRequest`, `Review`, `CmsPage`, `CmsBlock`, `Setting`,
`AuditLog`, `Cart`/`CartItem` (V3 — localStorage conservé d'ici là).

Décisions clés :
- **Snapshot des coûts dans OrderItem** : la marge d'une commande passée ne
  bouge pas quand le fournisseur change ses prix.
- **Pseudo-stock** : `availability` (in_stock / low / soldout) pilotée à la
  main ou par sync fournisseur, pas un compteur décrémenté.
- **Mapping variantes** : JSON `{variantLocaleId: skuFournisseur}` sur le
  lien produit-fournisseur — simple, suffisant sans API officielle.

### Services métier (`lib/services/`)

| Service | Responsabilité |
|---|---|
| `catalog` | CRUD produits/variantes/catégories, slugs auto, agrégat d'avis |
| `pricing` | markup configurable, calcul marge, alertes marge < seuil |
| `suppliers` | CRUD fournisseurs, liens, import URL, historique |
| `orders` | cycle de vie, filtres/export, retours/remboursements |
| `promotions` | validation coupon au checkout (serveur uniquement) |
| `cms` / `shop-settings` | contenus éditables, réglages typés |
| `audit` | journal de toutes les mutations admin (qui/quoi/avant/après) |
| `mailer` | e-mails transactionnels via SMTP configuré |

### Permissions & sécurité
- `AdminUser` individuels + rôles : `owner` (tout), `manager` (catalogue,
  commandes, promos, contenu), `support` (commandes, clients, lecture seule
  ailleurs). Vérification par middleware sur `/api/admin/*`.
- Zod sur toutes les entrées ; suppression = archivage (soft delete) +
  confirmation ; actions destructives journalisées ; pagination partout.

### Jobs / cron
`sync-suppliers` (prix/dispo quand API disponibles), `margin-alerts`,
`session-cleanup`, `sitemap-refresh`. Implémentés en routes `/api/cron/*`
sécurisées par secret — déclenchables par cron système, Vercel Cron ou
Routine externe.

---

## Phase 4 — Implémentation (à dérouler après validation)

Ordre d'exécution : A (Prisma + migration + CRUD produits) → B (fournisseurs,
marges, import) → C (opérations) → D (marketing/CMS/paramètres) → E (rôles,
SEO, QA). Chaque phase livrée testée (lint, build, parcours navigateur) et
poussée sur `main`.

## Phase 5 — QA (check-lists à dérouler à chaque phase)

**Admin** : CRUD produit complet avec variantes ; import URL → produit
publié ; marge recalculée après changement de coût ; alerte marge ; commande
filtrée/exportée ; coupon créé puis consommé au checkout ; audit log rempli ;
permissions par rôle vérifiées ; suppression = archive + restauration.
**Boutique** : parcours complet invité et connecté ; coupon appliqué ;
variante sélectionnée jusqu'à la commande ; pages légales accessibles.
**Responsive** : 360 px → 1440 px sur home, fiche, checkout, admin.
**Sécurité** : 401/403 sur toutes les routes admin sans session/rôle ;
validation zod ; aucune clé en clair côté client.
**Performance** : Lighthouse mobile > 85 ; listes paginées ; images WebP.
**SEO** : sitemap, robots, metadata, schema.org Product, breadcrumbs.
