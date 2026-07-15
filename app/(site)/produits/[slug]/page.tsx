import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCart from "@/components/AddToCart";
import ProductCard from "@/components/ProductCard";
import ReviewsSection from "@/components/ReviewsSection";
import Stars from "@/components/Stars";
import WishlistButton from "@/components/WishlistButton";
import { getProduct, searchProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/products";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return {};
  return {
    title: `${product.seoTitle ?? product.title} — PrivDrop`,
    description: product.seoDescription ?? product.description,
  };
}

const badgeStyles: Record<string, { label: string; className: string }> = {
  new: { label: "New", className: "bg-gold-500 text-ink-950" },
  sale: { label: "Sale", className: "bg-blood-600 text-bone-100" },
  soldout: { label: "Épuisé", className: "bg-ink-700 text-bone-300" },
};

const reassurance = [
  "Livraison suivie 10–20 jours, tracking sur ton compte",
  "Retours gratuits sous 30 jours",
  "Paiement sécurisé : CB, Apple Pay, PayPal, Orange Money, MTN MoMo, Wave",
];

/** Empêche une valeur administrable de fermer la balise script JSON-LD. */
function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export default async function ProduitPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const badge = product.badge ? badgeStyles[product.badge] : null;
  const related = (await searchProducts({ cat: product.categorySlug }))
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: product.title,
        description: product.shortDescription || product.description,
        image: product.images.map((i) => i.url),
        offers: {
          "@type": "Offer",
          priceCurrency: "EUR",
          price: product.priceEur,
          availability:
            product.availability === "soldout"
              ? "https://schema.org/OutOfStock"
              : "https://schema.org/InStock",
        },
        ...(product.rating.count > 0
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: product.rating.stars,
                reviewCount: product.rating.count,
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Boutique", item: "/produits" },
          {
            "@type": "ListItem",
            position: 2,
            name: product.category,
            item: `/produits?cat=${product.categorySlug}`,
          },
          { "@type": "ListItem", position: 3, name: product.title },
        ],
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <nav className="text-sm text-bone-300">
        <Link href="/produits" className="hover:text-bone-100">
          Boutique
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/produits?cat=${product.categorySlug}`} className="hover:text-bone-100">
          {product.category}
        </Link>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div
          className="relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-ink-700/60"
          style={{
            background: `radial-gradient(circle at 50% 35%, ${product.art.from}, ${product.art.to} 75%)`,
          }}
        >
          {/* Placeholder visuel : galerie photo produit à l'intégration des assets. */}
          <span aria-hidden className="select-none font-display text-[12rem] text-bone-100/80">
            {product.art.glyph}
          </span>
          {badge && (
            <span
              className={`absolute left-5 top-5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${badge.className}`}
            >
              {badge.label}
            </span>
          )}
        </div>

        <div className="flex flex-col">
          <p className="text-xs uppercase tracking-[0.3em] text-gold-400">{product.category}</p>
          <h1 className="mt-2 font-display text-4xl tracking-wide sm:text-5xl">{product.title}</h1>
          <div className="mt-3">
            <Stars stars={product.rating.stars} count={product.rating.count} />
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-semibold text-gold-400">
              {formatPrice(product.priceEur)}
            </span>
            {product.compareAtEur && (
              <span className="text-lg text-bone-300 line-through">
                {formatPrice(product.compareAtEur)}
              </span>
            )}
          </div>
          <p className="mt-6 leading-relaxed text-bone-300">{product.description}</p>
          <div className="mt-8 flex items-center gap-3">
            <div className="flex-1">
              <AddToCart product={product} />
            </div>
            <WishlistButton productId={product.id} />
          </div>
          <ul className="mt-8 space-y-2 border-t border-ink-700/60 pt-6 text-sm text-bone-300">
            {reassurance.map((item) => (
              <li key={item} className="flex gap-2">
                <span aria-hidden className="text-gold-400">
                  ✦
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ReviewsSection productId={product.id} />

      {related.length > 0 && (
        <section className="pt-20">
          <h2 className="font-display text-3xl tracking-wide sm:text-4xl">
            Complète ta panoplie
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
