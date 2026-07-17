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
  new: { label: "Nouveau", className: "bg-accent-soft text-accent" },
  sale: { label: "Promotion", className: "bg-accent text-white" },
  soldout: { label: "Épuisé", className: "bg-surface-subtle text-text-muted" },
};

const reassurance = [
  "Livraison suivie sous 10–20 jours, suivi disponible dans votre compte",
  "Retours gratuits sous 30 jours",
  "Paiement sécurisé : CB, Apple Pay, PayPal, Orange Money, MTN MoMo, Wave",
];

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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav className="text-sm text-text-muted">
        <Link href="/produits" className="hover:text-accent">
          Catalogue
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/produits?cat=${product.categorySlug}`} className="hover:text-accent">
          {product.category}
        </Link>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div
          className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-border bg-white"
          style={{
            background: "linear-gradient(145deg, #eeece7, #ffffff 78%)",
          }}
        >
          <span aria-hidden className="select-none font-display text-lg font-bold uppercase tracking-[0.3em] text-text-soft/70">
            PrivDrop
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
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{product.category}</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{product.title}</h1>
          <div className="mt-3">
            <Stars stars={product.rating.stars} count={product.rating.count} />
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-display text-3xl font-bold text-accent">
              {formatPrice(product.priceEur)}
            </span>
            {product.compareAtEur && (
              <span className="text-lg text-text-soft line-through">
                {formatPrice(product.compareAtEur)}
              </span>
            )}
          </div>
          <p className="mt-6 leading-relaxed text-text-muted">{product.description}</p>
          <div className="mt-8 flex items-center gap-3">
            <div className="flex-1">
              <AddToCart product={product} />
            </div>
            <WishlistButton productId={product.id} />
          </div>
          <ul className="mt-8 space-y-2 border-t border-border pt-6 text-sm text-text-muted">
            {reassurance.map((item) => (
              <li key={item} className="flex gap-2">
                <span aria-hidden className="text-accent">
                  ✓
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
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Produits similaires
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
