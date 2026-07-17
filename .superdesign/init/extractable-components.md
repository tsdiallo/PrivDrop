# Extractable PrivDrop Components

## Detected UI architecture

PrivDrop uses custom React components with Next.js App Router and Tailwind CSS 4 utilities. No shadcn/ui, Radix, MUI, Chakra, Ant Design, icon library, CSS Modules, or CSS-in-JS library was detected.

## Layout Components

## RootLayout
- Source: `app/layout.tsx`
- Category: layout
- Description: Global HTML/body shell that installs Bebas Neue and Inter variables, French locale, metadata, and base body flex layout.
- Extractable props: none beyond the framework-provided `children` slot.
- Hardcoded: French locale, metadata copy, font families, global height/flex/antialiasing classes.

## SiteLayout
- Source: `app/(site)/layout.tsx`
- Category: layout
- Description: Public storefront shell with cart state, sticky header, expanding main content, and footer.
- Extractable props: none beyond `children`; cart state is provider-driven.
- Hardcoded: Header/Footer placement, `flex-1` main behavior, `CartProvider` integration.

## Header
- Source: `components/Header.tsx`
- Category: layout
- Description: Sticky translucent storefront header with wordmark, search, primary links, account link, cart count, and cart drawer.
- Extractable props: `activeItem` (string, default: `""`), `cartCount` (number, default: `0`), `showSearch` (boolean, default: `true`).
- Hardcoded: PRIVDROP wordmark, Boutique/Collections/Club VIP labels, search placeholder, account/cart labels, utility classes.

## CartDrawer
- Source: `components/CartDrawer.tsx`
- Category: layout
- Description: Right-side shopping-cart overlay with backdrop, delivery progress, line editing, totals, checkout CTA, and payment reassurance.
- Extractable props: `isOpen` (boolean, default: `false`), `itemCount` (number, default: `0`), `freeShippingProgress` (number, default: `0`).
- Hardcoded: Header and empty-state copy, close/cart controls, payment reassurance, visual structure and classes.

## Footer
- Source: `components/Footer.tsx`
- Category: layout
- Description: Store footer with reassurance strip, brand block, categorized links, legal copy, and payment-method badges.
- Extractable props: none; navigation and payment labels are intentionally fixed brand content.
- Hardcoded: All reassurance copy, Boutique/Aide/Légal link groups, payment labels, PRIVDROP wordmark, copyright treatment.

## AdminLayout
- Source: `app/admin/layout.tsx`
- Category: layout
- Description: Responsive back-office shell with dark sidebar, ADMIN wordmark badge, admin navigation, and content canvas.
- Extractable props: `activeItem` (string, default: `"dashboard"`) when detached from pathname; otherwise only `children`.
- Hardcoded: PRIVDROP ADMIN wordmark, sidebar dimensions, responsive border/orientation classes, metadata.

## AdminNav
- Source: `components/admin/AdminNav.tsx`
- Category: layout
- Description: Responsive back-office navigation with active-row styling, storefront return link, and logout action.
- Extractable props: `activeItem` (string, default: `"dashboard"`), `showLogout` (boolean, default: `true`).
- Hardcoded: Twelve administration destinations, labels, icon-free presentation, styles, storefront return copy.

## CompteLayout
- Source: `app/(site)/compte/layout.tsx`
- Category: layout
- Description: Auth-gated customer-account shell with a responsive horizontal/vertical subnavigation.
- Extractable props: `activeItem` (string, default: `"overview"`), `isLoading` (boolean, default: `false`); framework shell also receives `children`.
- Hardcoded: Account destination labels/URLs, “Espace client” eyebrow, loading copy, redirection behavior, styles.

## Basic Components

## ProductCard
- Source: `components/ProductCard.tsx`
- Category: basic
- Description: Reusable commerce card with gradient glyph artwork, badge, rating, prices, and contextual cart/variant CTA.
- Extractable props: `badge` (`"new" | "sale" | "soldout" | null`, default: `null`), `isHovered` (boolean, default: `false`), `hasVariants` (boolean, default: `false`).
- Hardcoded: Badge labels/colors, CTA labels, card structure, hover motion, artwork treatment and utility classes; product content comes from the `product` model.

## CategoryTile
- Source: `components/CategoryTiles.tsx`
- Category: basic
- Description: Gradient collection tile pattern with oversized category glyph, title, tagline, and hover-shifting link affordance.
- Extractable props: `isHovered` (boolean, default: `false`).
- Hardcoded: “Collections” heading, “Explorer” CTA, gradient/glyph composition and responsive grid; category data is fetched from the catalog.

## CatalogFilters
- Source: `components/CatalogFilters.tsx`
- Category: basic
- Description: Search, category pills, result count, and sort-select pattern for the catalogue.
- Extractable props: `activeCategory` (string, default: `"all"`), `currentSort` (string, default: `"pertinence"`), `resultCount` (number, default: `0`), `showMobileSearch` (boolean, default: `true`).
- Hardcoded: Sort option labels, “Tout” label, search placeholder, pill/select styling; categories are supplied by `categories`.

## AddToCart
- Source: `components/AddToCart.tsx`
- Category: basic
- Description: Product-detail purchase control combining variant pills, quantity stepper, sold-out state, and primary CTA.
- Extractable props: `selectedVariantId` (string or null, default: `null`), `quantity` (number, default: `1`), `isSoldOut` (boolean, default: `false`).
- Hardcoded: Variant/quantity accessibility labels, CTA state copy, red primary action, gold selected state, utility classes; product data comes from `product`.

## Stars
- Source: `components/Stars.tsx`
- Category: basic
- Description: Compact five-star rating with localized numeric value and optional review count.
- Extractable props: `stars` (number, default: `0`), `count` (number, optional), `size` (string, default: `"text-sm"`).
- Hardcoded: Five-star scale, filled gold/empty ink colors, French screen-reader copy.

## WishlistButton
- Source: `components/WishlistButton.tsx`
- Category: basic
- Description: Circular heart toggle that reflects the current user’s wishlist and redirects anonymous users to sign in.
- Extractable props: `isActive` (boolean, default: `false`), `isAuthenticated` (boolean, default: `false`).
- Hardcoded: Heart glyphs, tooltip/screen-reader labels, circular border treatment, red active state.

## HeroSection
- Source: `components/Hero.tsx`
- Category: basic
- Description: Full-height storefront hero with radial blood/ink background, oversized `戦` glyph, editorial headline, and two pill CTAs.
- Extractable props: none; current content is CMS-driven and the visual/navigation pattern is fixed.
- Hardcoded: `戦` glyph, gradient, destinations, CTA labels, spatial composition and typography classes.

## Marquee
- Source: `components/Marquee.tsx`
- Category: basic
- Description: Infinite duplicated reassurance ticker separated by star glyphs with reduced-motion support.
- Extractable props: `isPaused` (boolean, default: `false`) if made interactive.
- Hardcoded: Separator glyph, duplicate-line structure, 40-second theme animation and border treatment; text comes from CMS content.

## MissionSection
- Source: `components/Mission.tsx`
- Category: basic
- Description: Centered dark editorial band with red `道` glyph and the PrivDrop brand story.
- Extractable props: none.
- Hardcoded: `道` glyph, heading, story copy, layout and styling.

## CommunitySignup
- Source: `components/Community.tsx`
- Category: basic
- Description: Gold-accented newsletter panel with decorative `伝`, email entry, join CTA, and joined confirmation state.
- Extractable props: `isJoined` (boolean, default: `false`), `isSubmitting` (boolean, default: `false`).
- Hardcoded: `伝` glyph, Club Légende copy, placeholder, CTA and success copy, gold/ink gradient styling.

## ReviewsSection
- Source: `components/ReviewsSection.tsx`
- Category: basic
- Description: Product review module with average summary, review list, interactive star picker, form feedback, and signed-in state.
- Extractable props: `isAuthenticated` (boolean, default: `false`), `selectedStars` (number, default: `0`), `isSubmitting` (boolean, default: `false`), `showSuccess` (boolean, default: `false`).
- Hardcoded: French labels/messages, star control, form layout and visual states; review content is data-driven from `productId`.

## BestSellersSection
- Source: `components/BestSellers.tsx`
- Category: basic
- Description: Reusable responsive product-grid section composed from ProductCard instances.
- Extractable props: none; product content is fetched and rendered as a fixed section pattern.
- Hardcoded: “Best Sellers” and restock copy, two-to-four-column responsive grid, section spacing.

## SourcingSection
- Source: `components/admin/SourcingSection.tsx`
- Category: basic
- Description: Back-office data panel for supplier links, cost/margin information, variant mapping, and expandable editing form.
- Extractable props: `showForm` (boolean, default: `false`), `isBusy` (boolean, default: `false`), `hasError` (boolean, default: `false`).
- Hardcoded: Supplier form labels, table/card structure, margin presentation and Tailwind classes; product/supplier data is model-driven.
