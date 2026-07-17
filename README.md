# PrivDrop

Boutique e-commerce premium de dropshipping centrée sur la culture **Shonen**
(figurines, vêtements, katanas déco, accessoires).

- 📐 Architecture, plan d'action et check-list de lancement : [`docs/ARCHITECTURE-ET-PLAN-ACTION.md`](docs/ARCHITECTURE-ET-PLAN-ACTION.md)
- 🖥️ **Storefront Next.js** : page d'accueil « Premium Shonen » (hero, marquee,
  best sellers, collections, mission, club VIP, footer de réassurance), thème
  sombre noir/rouge/or et interface mobile-first.
- 🔌 Catalogue, variantes, comptes, commandes et réglages persistés avec
  **Prisma + SQLite**. La couche [`lib/catalog.ts`](lib/catalog.ts) isole l'accès
  aux données pour faciliter une migration ultérieure.
- 💳 Checkout serveur ([`app/api/checkout`](app/api/checkout/route.ts)) avec
  Stripe (CB, wallets) et CinetPay (Orange Money, MTN MoMo, Wave). Le mode démo
  est automatique en développement mais **refusé par défaut en production** ;
  `ALLOW_DEMO_PAYMENTS=true` doit rester réservé à une préproduction sans vente réelle.
- 👤 **Espace client** (`/compte`) : comptes (scrypt + sessions httpOnly),
  historique et détail de commandes avec timeline et suivi 17TRACK, carnet
  d'adresses, favoris, avis produits avec badge « Achat vérifié ».
- 🛠️ **Back office** (`/admin`) : tableau de bord, commandes, catalogue et
  intégrations API. Le mot de passe historique `privdrop` n'est accepté qu'en
  développement ; configure `ADMIN_PASSWORD` ou crée un compte owner avant la mise en ligne.
- 🔔 Webhooks de paiement : `/api/webhooks/stripe` et `/api/webhooks/cinetpay`.
- 🗄️ La base SQLite convient au développement et à une instance persistante.
  Pour du serverless/multi-instance, migre vers une base durable compatible
  avec le schéma Prisma avant d'accepter des commandes réelles.

## Démarrer

```bash
cp .env.example .env
npm install
npm run dev       # http://localhost:3000
npm run check     # lint + TypeScript + build de production
```

## Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS v4 · Prisma · Zod
