# PrivDrop — conception PostgreSQL, paiements et déploiement Vercel

Date : 2026-07-17  
Branche : `agent/code-review-bugfixes`

## Objectif

Faire évoluer PrivDrop d’une démonstration SQLite vers une préproduction e-commerce cohérente, persistante et testable sur Vercel, avec PostgreSQL Neon, deux environnements isolés et correction des dix risques relevés pendant la revue de code.

Le résultat attendu est un déploiement Vercel en Preview relié à une branche Neon `preview`, validé avant toute promotion en Production reliée à la branche Neon `main`.

## Architecture retenue

Un projet Neon dédié nommé `privdrop-production` contiendra deux branches :

- `main` : base destinée à Vercel Production ;
- `preview` : base destinée aux Preview Deployments Vercel.

Les deux branches utiliseront le même schéma Prisma PostgreSQL. La branche `preview` contiendra des données de test réalistes. La branche `main` sera initialisée avec le catalogue, les paramètres nécessaires et un compte administrateur, mais sans faux clients ni fausses commandes.

Les variables `DATABASE_URL` seront séparées par environnement Vercel. Les migrations seront appliquées d’abord sur `preview`, testées, puis appliquées à `main` après validation.

## Modèle de données

### Catalogue

- `Category`
- `Product`
- `ProductVariant`
- `ProductImage`
- `Review`
- `WishlistItem`

### Clients et administration

- `User`
- `Address`
- `Session`
- `AdminUser`
- `AdminSession`
- `AuditLog`

Les sessions restent stockées en base. Les connexions client et administrateur utiliseront un rate limiting persistant par IP et par compte.

### Commandes et paiements

`Order` conservera les dates métier suivantes :

- `paidAt`
- `shippedAt`
- `deliveredAt`
- `cancelledAt`

Un modèle `Payment` enregistrera au minimum :

- fournisseur : Stripe ou CinetPay ;
- référence de commande ;
- identifiant de session fournisseur ;
- identifiant de transaction ou PaymentIntent lorsqu’il existe ;
- montant attendu ;
- devise attendue ;
- statut ;
- dates de création et de mise à jour.

Les montants monétaires applicatifs seront stockés en centimes entiers afin d’éviter les erreurs de flottants. Les conversions de devise resteront explicites et les montants reçus des prestataires seront comparés au montant attendu.

### Coupons

Les coupons disposeront d’un mécanisme de réservation et de consommation atomique. Une réservation sera associée à une commande en attente. Elle sera confirmée au paiement ou libérée en cas d’échec, d’expiration ou d’annulation.

### Retours

Le délai de retour de trente jours commencera à `deliveredAt`, jamais à la date de création de commande. Une contrainte empêchera plusieurs demandes actives simultanées pour la même commande.

## Flux de paiement

1. Validation stricte du panier, des variantes, des disponibilités et des prix côté serveur.
2. Validation et réservation transactionnelle du coupon.
3. Création de la commande en statut `pending` avant tout appel au prestataire.
4. Création de la session Stripe ou CinetPay avec la référence de commande.
5. Enregistrement des identifiants fournisseur dans `Payment`.
6. Redirection du client.
7. Réception du webhook signé.
8. Vérification du fournisseur, de la référence, du statut encaissé, du montant et de la devise.
9. Transition atomique `pending -> paid` et confirmation de la réservation du coupon.
10. Envoi de l’e-mail transactionnel après commit.

En cas d’échec lors de la création de la session fournisseur, la commande sera annulée et la réservation du coupon libérée. Si un webhook arrive avant que la commande ou le paiement soit lisible, l’endpoint renverra une erreur temporaire afin de provoquer une nouvelle livraison.

## Corrections obligatoires des dix points de revue

### 1. Persistance PostgreSQL

- remplacer le provider Prisma SQLite par PostgreSQL ;
- supprimer la copie de base vers `/tmp` ;
- supprimer la génération de `seed.db` au build ;
- utiliser Neon pour toutes les écritures persistantes.

### 2. Course entre session de paiement et commande

- créer la commande avant la session fournisseur ;
- conserver une transaction applicative cohérente ;
- annuler proprement la commande en cas d’échec fournisseur ;
- renvoyer un statut HTTP réessayable si le webhook ne trouve pas encore son paiement.

### 3. Validation du paiement

Stripe et CinetPay devront vérifier :

- référence de commande ;
- montant exact ;
- devise ;
- statut réellement encaissé ;
- identifiant fournisseur associé à la commande.

### 4. Transitions administratives

Matrice autorisée :

- `pending -> paid | cancelled`
- `paid -> shipped | cancelled`
- `shipped -> delivered`
- `delivered` et `cancelled` sont terminaux hors procédure explicite de remboursement.

L’e-mail d’expédition ne partira qu’au premier passage vers `shipped`. Les changements financiers sensibles seront réservés à `manager` ou `owner`.

### 5. Retours

- début du délai à `deliveredAt` ;
- une seule demande active par commande ;
- validation transactionnelle de l’éligibilité.

### 6. Coupons

- réservation atomique ;
- respect transactionnel de `maxUses` ;
- confirmation au paiement ;
- libération à l’annulation ou l’expiration.

### 7. Monnaie

- prix, sous-totaux, remises, frais et totaux en centimes entiers ;
- conversions explicites aux frontières Stripe et CinetPay ;
- aucune comparaison métier basée sur des `Float`.

### 8. Rate limiting

- limitation persistante sur login client et admin ;
- clé combinant IP et identifiant normalisé ;
- fenêtre glissante ou compteur expirant ;
- réponse `429` avec temporisation ;
- nettoyage automatique des entrées expirées.

### 9. PayPal

- retrait complet du type, du schéma checkout, des paramètres visibles et des chemins de code tant que le connecteur n’existe pas.

### 10. E-mails

- échappement HTML de toute donnée dynamique ;
- timeout réseau ;
- utilisation de `waitUntil` ou attente contrôlée compatible Vercel ;
- aucune perte silencieuse d’un envoi après terminaison de fonction ;
- déduplication des e-mails de paiement et d’expédition.

## Données de test Preview

La branche `preview` sera seedée de manière déterministe avec environ :

- 8 à 12 catégories ;
- 100 produits ;
- variantes et images cohérentes ;
- 50 clients fictifs avec adresses ;
- 200 commandes réparties entre `pending`, `paid`, `shipped`, `delivered` et `cancelled` ;
- paiements Stripe et CinetPay fictifs cohérents avec les commandes ;
- coupons actifs, expirés, limités et épuisés ;
- fournisseurs et liens produits ;
- demandes de retour admissibles et refusées ;
- comptes administrateur `owner`, `manager` et `support` ;
- journaux d’audit.

Les identifiants de test seront documentés dans un fichier réservé au développement et aucun secret réel ne sera commité.

La branche `main` recevra uniquement les données nécessaires au démarrage de la boutique, sans commandes ou clients fictifs.

## Tests et validation

### Tests automatisés

- tests unitaires des calculs monétaires ;
- tests de la matrice de statuts ;
- tests des réservations de coupons concurrentes ;
- tests de signatures et payloads webhooks ;
- tests des montants et devises incorrects ;
- tests du rate limiting ;
- tests des droits `support`, `manager`, `owner` ;
- tests de la fenêtre de retour ;
- tests d’échappement HTML des e-mails.

### CI

La CI exécutera au minimum :

- installation reproductible ;
- génération Prisma ;
- lint ;
- typecheck ;
- tests ;
- build Next.js ;
- validation du schéma Prisma.

Les tests de base utiliseront un PostgreSQL de CI, pas SQLite.

### Validation Preview

Après déploiement Preview :

- ouverture du catalogue ;
- inscription et connexion ;
- panier et coupon ;
- création de commande de test ;
- simulation contrôlée des webhooks ;
- vérification des transitions en base ;
- vérification des rôles admin ;
- vérification des retours ;
- inspection des logs Vercel et erreurs runtime.

La promotion Production est interdite tant que les tests, le build, le smoke test Preview et l’inspection des logs ne sont pas concluants.

## Déploiement

1. Créer le projet Neon dédié.
2. Créer la branche `preview` depuis `main`.
3. Relier les chaînes de connexion aux environnements Vercel correspondants.
4. Appliquer le schéma et le seed de test sur `preview`.
5. Déployer la branche GitHub en Preview.
6. Exécuter les tests fonctionnels et inspecter les logs.
7. Appliquer le schéma et le seed minimal sur Neon `main`.
8. Déployer en Production uniquement après validation.

## Hors périmètre

- implémentation PayPal ;
- remboursements automatisés auprès des prestataires ;
- synchronisation temps réel complète des stocks fournisseurs ;
- migration de données commerciales historiques inexistantes ;
- changement majeur de design de l’interface.

## Critères de réussite

- aucune dépendance SQLite en exécution ou au build ;
- données persistantes et isolées entre Preview et Production ;
- aucune commande payée sans validation du montant et de la devise ;
- aucune surconsommation de coupon sous concurrence ;
- transitions de commande contrôlées ;
- retours calculés depuis la livraison ;
- connexions protégées contre les tentatives répétées ;
- CI complète verte ;
- Preview fonctionnelle et observée avant Production.
