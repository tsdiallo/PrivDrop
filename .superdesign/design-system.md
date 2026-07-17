# PrivDrop — Marketplace généraliste premium

## Product context

PrivDrop is a French-language general marketplace for an international francophone
audience (France, Europe, francophone Africa, Canada). It must be immediately read
as a broad multi-category commerce platform, never as a manga, anime, Japanese,
gaming-only, or niche store.

Primary jobs: discover products across many standard retail categories, search and
filter quickly, compare price/availability/reviews, add to cart, order securely,
track orders, manage an account, and administer catalogue/orders.

Key surfaces: global marketplace header/search/category navigation, home discovery,
catalogue listing and filters, product detail, cart drawer, checkout/confirmation,
account, and admin.

## Visual direction

- Premium, clean, credible, contemporary, universal and conversion-oriented.
- Shopify-like whitespace and hierarchy combined with Amazon-like transactional
  clarity, catalogue density and trust signals.
- Soft light-first interface with low glare. Avoid pure high-contrast white/blue
  combinations, dark niche styling, aggressive gradients, neon,
  purple AI aesthetics, Japanese glyphs, manga/anime references, and decorative
  effects that reduce product clarity.
- One controlled CTA accent. Product content, price and availability dominate.

## Colour tokens

```css
:root {
  --color-page: #f6f4f0;
  --color-surface: #ffffff;
  --color-surface-subtle: #eeece7;
  --color-border: #ddd9d1;
  --color-border-strong: #c9c3b9;
  --color-text: #25302f;
  --color-text-muted: #66706d;
  --color-text-soft: #858d89;
  --color-accent: #285f5a;
  --color-accent-hover: #1f4c48;
  --color-accent-soft: #e4eeeb;
  --color-success: #18794e;
  --color-success-soft: #e9f7f0;
  --color-warning: #a15c00;
  --color-warning-soft: #fff4db;
  --color-danger: #c62f3a;
  --color-danger-soft: #ffedef;
  --color-rating: #e79b16;
}
```

The palette must feel calm and comfortable for long catalogue sessions: warm
off-white page areas, white cards, charcoal-green text and a muted petrol-green
accent. Avoid saturated electric blue and large areas of the accent colour. Use
accent for primary actions and selected/focus states only. Use success for
stock and delivery confirmation, danger for destructive/error states, and rating
amber only for stars/review metadata.

## Typography

- Heading, prices and strong commercial elements: Plus Jakarta Sans, 600/700/800.
- Body and UI: Inter, 400/500/600.
- Fallback: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.
- H1 40–48px desktop / 30–36px mobile; H2 28–34px; H3 18–22px.
- Body 15–16px; compact UI/meta 12–14px.
- Large headings use `letter-spacing: -0.02em`; body uses normal tracking.
- Prices use heading font, weight 700 and `font-feature-settings: "tnum"`.
- French formatting: `1 299,99 €`, dates `JJ/MM/AAAA`.

## Spacing, shape and elevation

```css
:root {
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-10: 2.5rem;
  --space-12: 3rem;
  --space-16: 4rem;
  --radius-sm: 6px;
  --radius-md: 9px;
  --radius-lg: 12px;
  --radius-xl: 16px;
  --shadow-sm: 0 1px 2px rgba(16, 24, 40, 0.05);
  --shadow-md: 0 8px 24px rgba(16, 24, 40, 0.08);
  --shadow-hover: 0 14px 32px rgba(16, 24, 40, 0.12);
  --transition-fast: 160ms ease;
  --transition-base: 190ms ease;
}
```

Use thin neutral borders and restrained shadows. Product cards use 8–12px radii;
buttons and form controls are not excessively pill-shaped unless the existing DOM
already relies on that geometry.

## Layout system

- Mobile-first, no horizontal overflow.
- Main content max width around 1280–1440px with 16px mobile, 24px tablet, 32px
  desktop gutters.
- Sticky global header. Search is the strongest header element and stays central
  on desktop. Account, order tracking and cart remain immediately visible.
- Existing navigation structure should visually suggest a rich category tree. Do
  not invent wrappers or mega-menu DOM until explicitly approved.
- Catalogue uses compact filters, clear sort state and a dense but breathable grid.
- Product details keep media, title/rating/price/availability and primary CTA above
  the fold whenever possible.

## Advertising inventory

Advertising reservations are an explicit product requirement. They must look like
quiet, clearly labelled inventory rather than promotional UI created by PrivDrop.

- `Top leaderboard`: immediately below the sticky header and before the hero.
  Desktop reservation 970 × 90px within the content container; mobile fallback
  320 × 100px. Label `Publicité` above or inside the frame.
- `In-content native banner`: between the best-seller grid and category section.
  Desktop reservation up to 970 × 250px; compact responsive aspect on mobile.
- Use `--color-surface-subtle`, a dashed `--color-border-strong` outline, muted
  label text and no accent fill. Empty ad slots should not resemble clickable CTAs.
- Reserve stable dimensions to prevent layout shift. The design may add these two
  dedicated structural slots because the user explicitly requested them.
- Do not place advertising inside checkout, account authentication, order
  confirmation or primary product purchase controls.

## Components

### Product cards

- White surface, subtle neutral border, 8–12px radius.
- Product image dominates with neutral image background.
- Clear order: category/meta, product title, rating/count, price/promotion,
  delivery/stock, CTA.
- Hover raises by no more than 2px with `--shadow-hover`; transition 150–200ms.
- Labels in natural French: `Nouveau`, `Promotion`, `Épuisé`, `Ajouter au panier`,
  `Choisir une option`.

### Buttons and links

- Primary: solid accent, white text, weight 600, clear hover/active/focus-visible.
- Secondary: white or subtle surface with border; ghost for tertiary navigation.
- Focus-visible uses a 2px accent ring with sufficient offset.
- One visually dominant CTA per zone.

### Forms

- White fields, strong text, muted placeholder, neutral border and 8–10px radius.
- Minimum interactive height 42px; clear focus, error and disabled states.
- Labels remain visible; never rely on placeholder alone.

### Badges and trust

- Compact badges for promotion, stock, delivery, reviews and `Choix PrivDrop`.
- Trust signals are present but quiet: secure payment, tracked delivery, 30-day
  returns and support.

## Motion and interaction

- 150–200ms transitions for colour, border, shadow and 1–2px transforms.
- No large scaling, parallax or decorative looping motion in primary commerce UI.
- Respect `prefers-reduced-motion`.

## Content rules

- All customer-facing UI is professional natural French.
- Replace `Best Sellers` with `Meilleures ventes`, `New` with `Nouveau`, `Sale`
  with `Promotion`, niche collection language with catalogue/category language.
- Remove Japanese glyphs, Shonen/otaku/manga/anime copy, katanas/figurines as the
  defining navigation, and niche product placeholders.
- Standard categories include High-Tech, Électroménager, Maison, Mode, Beauté,
  Sport, Auto, Bricolage, Jeux vidéo, Jouets, Livres, Épicerie, Animalerie and
  Voyage.

## Implementation constraints

- Visual layer only until explicit structural approval.
- Preserve rendered DOM tree, functional class names, IDs, data attributes, form
  fields, props, imports, handlers, hooks, state and business logic.
- Do not create or remove wrappers, change navigation semantics, or rewrite React.
- Purely visual French/de-niche copy may change only when it is not used by logic or
  selectors.
- Any structural proposal must be documented with what/why/risk/CSS-only fallback
  and requires explicit approval before implementation.
