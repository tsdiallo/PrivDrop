# PrivDrop — Boutique E-commerce Premium « Shonen » (Dropshipping)

> Architecture technique, choix d'apps/plugins, recommandations UX/UI et plan d'action de lancement.
> Cible : audience internationale (Europe/US) avec un focus fort sur l'Afrique francophone.

---

## Raisonnement pas-à-pas

### Étape 1 — Analyse du contexte et des besoins business

- **Modèle** : dropshipping → pas de stock, dépendance forte aux fournisseurs (AliExpress, CJ, Zendrop). L'automatisation commande→fournisseur→tracking est le cœur du système.
- **Positionnement** : « premium Shonen » → le design doit compenser la perception « dropshipping » par une image de marque haut de gamme (dark mode, visuels soignés, storytelling).
- **Marchés** : Europe/US (CB, Apple Pay, Google Pay) **et** Afrique francophone (Orange Money, MTN MoMo, Wave). Aucune passerelle unique ne couvre les deux : il faut **combiner** Stripe + un agrégateur africain.
- **Équipe réduite** : privilégier une solution qui minimise la maintenance technique (mises à jour, sécurité, PCI-DSS) au profit du marketing et du sourcing produit.
- **Risque majeur** : la propriété intellectuelle (marques Shonen sous licence). À traiter dès le sourcing, pas après.

### Étape 2 — Choix de l'architecture : Shopify vs stack custom

| Critère | Shopify | Custom (Next.js + Node) |
|---|---|---|
| Time-to-market | ~2–4 semaines | 3–6 mois |
| Apps dropshipping natives | DSers, CJ, Zendrop en 1 clic | Intégrations API à développer |
| Paiements Afrique | Apps Paystack/Flutterwave existantes | SDK à intégrer soi-même |
| PCI-DSS / sécurité | Géré par Shopify | À votre charge |
| Liberté de design | Bonne (thèmes + Liquid), excellente en headless | Totale |
| Coût initial | ~39 $/mois + apps | Développement élevé |

**Décision : Shopify** pour le MVP. La quasi-totalité des besoins (catalogue synchronisé, comptes clients, checkout, e-mails transactionnels, apps de dropshipping, plugins de paiement africains) existe déjà sur l'écosystème. Le custom ne se justifie que si le volume et les besoins spécifiques le réclament — auquel cas la **migration headless (Shopify Hydrogen ou Next.js + Storefront API)** est la trajectoire naturelle : on garde le back-office Shopify et on remplace uniquement le front. On ne jette rien.

### Étape 3 — Apps de dropshipping et passerelles de paiement

**Dropshipping** :
- **DSers** (partenaire officiel AliExpress) : import produits, commandes groupées, synchro stocks/prix automatique. Le standard pour démarrer.
- **CJdropshipping** : entrepôts multiples (dont options plus rapides vers l'Afrique/Europe), branding possible (packaging), bon complément qualité.
- **Zendrop** : fournisseurs vérifiés US/EU, délais courts pour Europe/US, utile pour le haut du catalogue « premium ».
- Recommandation : **DSers + CJ en parallèle**, Zendrop en option pour les best-sellers Europe/US.

**Paiements** :
- **Europe / US** : **Stripe** (Visa/Mastercard, Apple Pay, Google Pay, Link). Attention : Shopify Payments (propulsé par Stripe) est indisponible dans la plupart des pays africains — si la société est immatriculée en Afrique de l'Ouest, Stripe direct ne sera pas disponible non plus ; dans ce cas l'agrégateur africain gère aussi les CB internationales.
- **Afrique francophone** :
  - **CinetPay** ou **PayDunya** : couverture Orange Money / MTN MoMo / Moov / Wave sur Sénégal, Côte d'Ivoire, Mali, Burkina, Cameroun… Plugins Shopify et WooCommerce disponibles, SDK REST pour stack custom.
  - **Flutterwave** : couverture panafricaine large (mobile money + cartes), app Shopify officielle, bon si on vise aussi l'Afrique anglophone.
  - **Paystack** (filiale de Stripe) : excellent mais centré Nigeria/Ghana/Afrique du Sud/Côte d'Ivoire — moins complet sur le mobile money francophone que CinetPay/PayDunya.
  - **Bizao** : orienté opérateurs (Orange, MTN), pertinent en B2B/volume, intégration plus lourde.
- **Combinaison recommandée** : `Stripe (ou Shopify Payments si éligible) pour EU/US` + `CinetPay ou PayDunya pour l'Afrique francophone` + `Flutterwave en secours panafricain`. Shopify affiche les moyens de paiement selon le pays du client.

### Étape 4 — Conception UI/UX (style « Premium Shonen »)

- Direction artistique : **noir profond (#0A0A0A), rouge sang (#C8102E), accents or (#D4AF37)**, typographie display forte (ex. Clash Display / Bebas Neue) + sans-serif lisible (Inter/Satoshi).
- Thème Shopify de base : **Dawn** (gratuit, performant) personnalisé, ou un thème premium orienté image (Prestige, Impact) si budget.
- Sections : Hero plein écran vidéo, marquee d'avis/presse, grille Best Sellers avec badges, tuiles catégories, bloc Histoire/Mission, bloc Communauté/VIP, footer de réassurance. Détail en section 3 de la réponse finale.

### Étape 5 — Plan d'action

Découpage en 6 phases (setup → sourcing → design → paiements → tests → lancement), avec un MVP strict à 4–6 semaines et une V2 (headless, bundles, fidélité) après validation du marché. Détail en section 2.

---

# Réponse finale

## 1. Architecture technique recommandée

### Stack

```
Client (mobile-first)
   │
   ▼
Shopify (thème Dawn personnalisé — Online Store 2.0)
   │  Storefront : catalogue, comptes clients, checkout
   ▼
Apps dropshipping : DSers (AliExpress) + CJdropshipping [+ Zendrop]
   │  Import produits, synchro stocks/prix, transmission commandes
   ▼
Fournisseurs (AliExpress / CJ / Zendrop)
   │
   ▼
Tracking (17TRACK / app native) → e-mail + espace client
```

Flux de commande automatisé :
`Client → Checkout Shopify → Paiement (Stripe | CinetPay/PayDunya | Flutterwave) → DSers/CJ → Fournisseur → N° de suivi synchronisé → Notification client`

### Apps / plugins recommandés

| Besoin | App | Pourquoi |
|---|---|---|
| Dropshipping AliExpress | **DSers** | Partenaire officiel, commandes en masse, synchro auto stocks/prix |
| Dropshipping qualité/délais | **CJdropshipping** | Entrepôts multiples, branding packaging, POD |
| Fournisseurs US/EU rapides | **Zendrop** (optionnel) | Délais courts pour clients EU/US |
| Tracking | **17TRACK** ou Track123 | Page de suivi de commande brandée |
| Avis clients | **Judge.me** ou Loox | Avis photo, import AliExpress, prix abordable |
| E-mail marketing | **Klaviyo** (ou Omnisend) | Flows panier abandonné, welcome, post-achat |
| Upsell/bundles | **ReConvert** ou Bundler | AOV en post-purchase (V2) |
| SEO/perf images | Shopify natif + TinyIMG | Lazy loading, compression, balises |

### Paiements

- **Clients Europe / US** : **Shopify Payments** si la société est immatriculée dans un pays éligible (France, etc.) — sinon **Stripe**. Couvre CB Visa/Mastercard, Apple Pay, Google Pay. Activer PayPal Express en complément (réassurance forte en EU).
- **Clients Afrique francophone** : **CinetPay** ou **PayDunya** via leur app/plugin Shopify → Orange Money, MTN MoMo, Moov Money, Wave, + cartes locales. **Flutterwave** en alternative panafricaine (app Shopify officielle).
- **Si stack custom (V2 headless)** : SDK Stripe (Payment Element) + API REST CinetPay/PayDunya/Flutterwave côté Node.js, webhooks de confirmation obligatoires.
- Devises : activer **Shopify Markets** → EUR/USD pour EU/US, XOF/XAF pour l'Afrique de l'Ouest/Centrale, prix arrondis par marché.

### ⚠️ Légal & licences (à lire avant le sourcing)

- Le merchandising à l'effigie de personnages (Naruto, One Piece, DBZ…) est **protégé par le droit d'auteur et le droit des marques**. Vendre des produits contrefaits expose à : fermeture de la boutique Shopify, gel des fonds Stripe/PayPal, poursuites.
- Stratégie recommandée :
  - Produits **officiels sous licence** quand c'est possible (figurines Banpresto/Good Smile via fournisseurs autorisés) ;
  - Produits **« inspirés » génériques** (esthétique samouraï/katana/streetwear japonais sans logo ni personnage déposé) ;
  - Ne jamais utiliser les noms de franchises dans la marque, le domaine ou les publicités.
- Vérifier les AUP de Shopify, Stripe et des agrégateurs (la contrefaçon est un motif de bannissement explicite chez tous).

---

## 2. Plan d'action détaillé

### Phase 0 — Setup (semaine 1)
- [ ] Créer la société / statut juridique (déterminant pour l'éligibilité Shopify Payments vs Stripe vs agrégateur).
- [ ] Acheter le domaine, créer la boutique Shopify (plan Basic), e-mails pro.
- [ ] Configurer Shopify Markets (EU/US + pays cibles Afrique), langues FR/EN, devises.

### Phase 1 — Sourcing & catalogue (semaines 1–2)
- [ ] Installer DSers + CJdropshipping, connecter les comptes fournisseurs.
- [ ] Sélectionner 30–50 produits (figurines, vêtements, katanas déco, accessoires) — filtrés sur le risque IP (voir légal).
- [ ] Règles de pricing automatiques dans DSers : marge ×2,5–3, prix psychologiques, prix barrés.
- [ ] Réécrire titres/descriptions (jamais les textes AliExpress), photos détourées sur fond neutre.
- [ ] Structurer les collections : Figurines / Vêtements / Katanas / Accessoires + collection « Best Sellers ».

### Phase 2 — Design & front (semaines 2–3)
- [ ] Thème Dawn + personnalisation (palette sombre/rouge/or, typos, sections custom).
- [ ] Construire la home : Hero vidéo, marquee, grille Best Sellers, tuiles catégories, Histoire, bloc VIP, footer réassurance.
- [ ] Pages produit optimisées conversion : galerie zoom, badges, réassurance sous le bouton, upsell « souvent achetés ensemble ».
- [ ] Pages légales : CGV, confidentialité, livraison & retours (30 j), FAQ, contact, suivi de commande.
- [ ] Audit mobile complet (90 % du trafic attendu vient du mobile, surtout en Afrique).

### Phase 3 — Paiements & logistique (semaine 3)
- [ ] Activer Shopify Payments/Stripe + PayPal (EU/US).
- [ ] Créer le compte CinetPay ou PayDunya (KYC entreprise), installer le plugin, activer Orange Money/MTN MoMo/Wave.
- [ ] Configurer les zones de livraison et délais réalistes par région (Afrique : annoncer 10–20 j selon fournisseur ; envisager les entrepôts CJ les mieux placés).
- [ ] Installer 17TRACK, brancher les notifications de suivi.

### Phase 4 — Automatisation & marketing (semaine 4)
- [ ] Tester le flux complet : commande test → DSers → fournisseur → tracking → e-mail client.
- [ ] Klaviyo : flows panier abandonné, bienvenue (avec code -10 %), post-achat, avis.
- [ ] Judge.me : import d'avis, widget étoiles sur les cartes produit.
- [ ] Pixels : Meta Pixel + Conversions API, TikTok Pixel, GA4.

### Phase 5 — Tests & lancement (semaines 4–6)
- [ ] Dérouler la check-list de lancement (section 4).
- [ ] Soft launch : 10–20 commandes via une petite audience (communauté, amis) pour valider le flux de bout en bout.
- [ ] Lancement paid : TikTok/Meta ads sur 3–5 produits « héros », budget test, itération créas.

### MVP vs V2

| MVP (semaines 1–6) | V2 (mois 2–6, si traction) |
|---|---|
| Shopify + Dawn personnalisé | Headless Hydrogen/Next.js (Storefront API) |
| DSers + CJ, 30–50 produits | Élargissement catalogue, produits sous licence négociés |
| Stripe/Shopify Payments + CinetPay | Ajout Flutterwave, optimisation taux d'acceptation |
| Flows e-mail de base | Programme fidélité/VIP (Smile.io), SMS/WhatsApp marketing |
| — | Bundles & upsell avancés (ReConvert), drops exclusifs |
| — | Entrepôt/agent de sourcing dédié pour délais Afrique |

---

## 3. Recommandations UX/UI

- **Hero** : vidéo 5–8 s en boucle (figurine en rotation, lumière dramatique), titre bénéfice (« Porte la légende »), CTA principal « Découvrir la collection » + CTA secondaire « Rejoindre le club ». Dégradé noir→rouge en overlay pour la lisibilité.
- **Marquee** : bandeau défilant infini (avis 5★, « Livraison suivie », « Paiement Orange Money & MoMo », code promo du moment). Pause au survol, vitesse lente.
- **Cartes produit** : fond neutre uniforme, badge coloré (New = or, Sale = rouge, Épuisé = gris), au hover : zoom 1.05, ombre portée douce + léger glow rouge, apparition du bouton « Ajout rapide ».
- **Tuiles catégories** : 4 grandes tuiles pleine largeur en grille 2×2 (desktop) / carrousel (mobile), photo sombre + titre en typo display, translation légère au hover.
- **Micro-interactions** : compteur panier qui « pulse » à l'ajout ; toast de confirmation ; skeleton loaders ; transitions de page fondues ; barre « plus que X € pour la livraison offerte » dans le drawer panier.
- **Mobile-first** : navigation en bottom-sheet, filtres en drawer, sticky « Ajouter au panier » sur la page produit, checkout en 1 page, boutons ≥ 44 px.
- **Réassurance** : icônes paiement (Visa, MC, Apple Pay, Orange Money, MTN, Wave) visibles au footer **et** sous le bouton d'achat — décisif pour la confiance en Afrique francophone.
- **Performance** : images WebP/AVIF compressées, lazy loading natif, vidéo hero ≤ 3 Mo, police locale (pas de CDN externe), objectif LCP < 2,5 s sur mobile 3G — critique pour les connexions africaines.

---

## 4. Check-list de lancement

**Paiements**
- [ ] Commande test réelle avec CB (Stripe), Apple Pay, PayPal.
- [ ] Commande test Orange Money et MTN MoMo (mode sandbox CinetPay/PayDunya puis production).
- [ ] Webhooks de confirmation reçus, statuts de commande corrects, remboursement test.

**Flux dropshipping**
- [ ] Commande transmise automatiquement à DSers/CJ, numéro de suivi remonté, e-mail de tracking envoyé.
- [ ] Règles de stock : produit épuisé chez le fournisseur → badge « Épuisé » / retrait auto.

**E-mails & notifications**
- [ ] E-mails transactionnels (confirmation, expédition) traduits FR/EN et brandés.
- [ ] Flows Klaviyo actifs (panier abandonné, bienvenue), désinscription fonctionnelle.

**Légal & confiance**
- [ ] CGV, politique de retour 30 j, mentions légales, politique de confidentialité (RGPD), bannière cookies.
- [ ] Aucune image/nom de franchise déposée sur le site ni dans les pubs.

**Tracking & analytics**
- [ ] GA4, Meta Pixel + CAPI, TikTok Pixel : événements ViewContent / AddToCart / Purchase vérifiés.

**Technique**
- [ ] Audit Lighthouse mobile > 80, liens morts, 404 personnalisée, redirections.
- [ ] Test complet sur Android bas de gamme + réseau lent (audience Afrique).
- [ ] Domaine en HTTPS, e-mail DNS (SPF/DKIM) configurés.

---

## Synthèse des décisions

1. **Shopify** (thème Dawn personnalisé) pour le MVP ; migration **headless Next.js/Hydrogen** seulement si la traction le justifie.
2. **DSers + CJdropshipping** pour le sourcing et l'automatisation complète commande→fournisseur→tracking.
3. Paiements **combinés** : Shopify Payments/Stripe + PayPal pour EU/US, **CinetPay ou PayDunya** pour Orange Money/MTN MoMo/Wave en Afrique francophone, Flutterwave en option panafricaine.
4. Direction artistique **dark premium** (noir/rouge/or), mobile-first, performance optimisée pour connexions lentes.
5. **Zéro contrefaçon** : produits officiels ou « inspirés » génériques, pour protéger les comptes Shopify/Stripe et la marque.
