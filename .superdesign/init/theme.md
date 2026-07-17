# PrivDrop Theme Context

## Stack and styling model

- Framework: Next.js 16.2.10 App Router on React 19.2.4 and TypeScript 5.
- CSS: Tailwind CSS 4 through `@tailwindcss/postcss`; CSS-first theme declarations via `@theme`.
- Component library: none detected. The UI is custom React/Next.js markup styled directly with Tailwind utility classes.
- Fonts: Google Fonts through `next/font/google`: Bebas Neue for display typography and Inter for body typography.
- Tailwind config: no `tailwind.config.*` file. Tailwind v4 tokens live in `app/globals.css`.
- Core aesthetic: dark “Premium Shonen” storefront — near-black surfaces, blood-red action color, gold highlights, warm bone text, rounded cards/pills, restrained borders, gradients, oversized kanji and display typography.

## Token summary

- Ink: `#0a0a0a`, `#111013`, `#1a181d`, `#262229`
- Blood: `#c8102e`, `#e11d3f`, `#f43f5e`
- Gold: `#d4af37`, `#e3c565`
- Bone: `#f5f1e8`, `#c9c2b4`
- Display font: Bebas Neue with Arial Narrow fallback
- Body font: Inter with system sans fallback
- Custom motion: 40-second infinite horizontal marquee; motion-reduced variant is applied at component level.
- Radius/spacing/shadows/breakpoints: Tailwind v4 defaults, composed directly in component utility classes; no custom scale is declared.

## Japanese-inspired visual content

Hardcoded decorative glyphs visible in shared sections:

- `戦` in `components/Hero.tsx`
- `道` in `components/Mission.tsx`
- `伝` in `components/Community.tsx`
- `新` as the default admin product glyph in `app/admin/produits/[id]/page.tsx`

Data-driven category and product artwork also exposes the glyph set `鬼`, `侍`, `刀`, `炎`, `浪`, `月`, `天`, `墨`, `狼`, `修`, `夜`, `門`, `影`, `戦`, `陣`, `覚`, `焔`, and `架` from `prisma/seed-lib.mjs`. These glyphs are rendered as oversized typographic artwork by category tiles, product cards, the cart, and product details.

## Complete `app/globals.css`

Length at extraction: 40 lines, 913 characters as read by PowerShell (`Get-Content -Raw`).

```css
@import "tailwindcss";

@theme {
  /* Palette « Premium Shonen » : noir profond, rouge sang, or */
  --color-ink-950: #0a0a0a;
  --color-ink-900: #111013;
  --color-ink-800: #1a181d;
  --color-ink-700: #262229;
  --color-blood-600: #c8102e;
  --color-blood-500: #e11d3f;
  --color-blood-400: #f43f5e;
  --color-gold-500: #d4af37;
  --color-gold-400: #e3c565;
  --color-bone-100: #f5f1e8;
  --color-bone-300: #c9c2b4;

  --font-display: var(--font-display), "Arial Narrow", sans-serif;
  --font-sans: var(--font-body), ui-sans-serif, system-ui, sans-serif;

  --animate-marquee: marquee 40s linear infinite;

  @keyframes marquee {
    from {
      transform: translateX(0);
    }
    to {
      transform: translateX(-50%);
    }
  }
}

body {
  background-color: var(--color-ink-950);
  color: var(--color-bone-100);
}

::selection {
  background-color: var(--color-blood-600);
  color: var(--color-bone-100);
}
```
## Complete `postcss.config.mjs`

```js
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

## Complete font/theme host: `app/layout.tsx`

There is no dedicated theme provider. The root layout creates the font CSS variables and global document/body styling context.

```tsx
import type { Metadata } from "next";
import { Bebas_Neue, Inter } from "next/font/google";
import "./globals.css";

const display = Bebas_Neue({
  variable: "--font-display",
  weight: "400",
  subsets: ["latin"],
});

const body = Inter({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PrivDrop — L'arsenal Shonen premium",
  description:
    "Figurines, vêtements, katanas déco et accessoires inspirés de l'univers Shonen. Livraison suivie, retours 30 jours, paiement CB et mobile money.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
```
