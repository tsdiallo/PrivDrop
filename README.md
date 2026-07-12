# PrivDrop

Boutique e-commerce premium de dropshipping centrée sur la culture **Shonen**
(figurines, vêtements, katanas déco, accessoires).

- 📐 Architecture, plan d'action et check-list de lancement : [`docs/ARCHITECTURE-ET-PLAN-ACTION.md`](docs/ARCHITECTURE-ET-PLAN-ACTION.md)
- 🖥️ Ce dépôt contient le **storefront Next.js** (front headless) : page d'accueil
  « Premium Shonen » (hero, marquee, best sellers, collections, mission, club VIP,
  footer de réassurance), thème sombre noir/rouge/or, mobile-first.
- 🔌 Le catalogue est servi par des données mock ([`lib/products.ts`](lib/products.ts)) ;
  la couche de données est prête à être rebranchée sur l'API Shopify Storefront
  (GraphQL) sans toucher aux composants.
- 💳 Checkout complet : formulaire de livraison, création de session côté
  serveur ([`app/api/checkout`](app/api/checkout/route.ts)) avec abstraction
  de prestataires ([`lib/payments.ts`](lib/payments.ts)) — Stripe (CB, wallets)
  et CinetPay (Orange Money, MTN MoMo, Wave). Sans clés API (`.env.example`),
  le flux tourne en **mode démo** jusqu'à la page de confirmation.
- 👤 **Espace client** (`/compte`) : comptes (scrypt + sessions httpOnly),
  historique et détail de commandes avec timeline et suivi 17TRACK, carnet
  d'adresses, favoris, avis produits avec badge « Achat vérifié ».
- 🛠️ **Back office** (`/admin`) : tableau de bord, commandes (statuts,
  tracking), catalogue, et page Intégrations API où coller les clés
  (Stripe, CinetPay, CJ/DSers, Klaviyo, 17TRACK…). Webhooks :
  `/api/webhooks/stripe` et `/api/webhooks/cinetpay`.
- 🗄️ Données (comptes, commandes, avis, clés) dans `data/` (hors git) —
  à remplacer par une base pour un déploiement serverless/multi-instance.

## Démarrer

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # build de production
```

## Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS v4
