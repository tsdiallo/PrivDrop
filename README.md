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

## Démarrer

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # build de production
```

## Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS v4
