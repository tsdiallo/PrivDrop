// Accès catalogue côté serveur (Prisma). Les composants et routes ne
// manipulent que les types de lib/products.ts — brancher une autre source
// (Shopify Storefront, autre base) ne touche que ce fichier.

import type { Prisma } from "@prisma/client";
import { db } from "./db";
import type { Availability, Badge, Category, Product, SortKey } from "./products";

type ProductRow = Prisma.ProductGetPayload<{
  include: { category: true; variants: true; images: true };
}>;

const productInclude = {
  category: true,
  variants: { orderBy: { position: "asc" as const } },
  images: { orderBy: { position: "asc" as const } },
};

function toBadge(row: ProductRow): Badge {
  if (row.availability === "soldout") return "soldout";
  if (row.compareAtEur && row.compareAtEur > row.priceEur) return "sale";
  if (row.isNew) return "new";
  return null;
}

export function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category.title,
    categorySlug: row.category.slug,
    priceEur: row.priceEur,
    compareAtEur: row.compareAtEur,
    availability: row.availability as Availability,
    badge: toBadge(row),
    shortDescription: row.shortDescription,
    description: row.description,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    rating: { stars: Math.round(row.ratingAvg * 10) / 10, count: row.ratingCount },
    art: { from: row.artFrom, to: row.artTo, glyph: row.artGlyph },
    images: row.images.map((i) => ({ url: i.url, alt: i.alt })),
    variants: row.variants.map((v) => ({
      id: v.id,
      title: v.title,
      sku: v.sku,
      priceEur: v.priceEur,
      availability: v.availability as Availability,
    })),
  };
}

export async function getCategories(): Promise<Category[]> {
  const rows = await db.category.findMany({ orderBy: { position: "asc" } });
  return rows.map((c) => ({
    slug: c.slug,
    title: c.title,
    tagline: c.tagline,
    art: { from: c.artFrom, to: c.artTo, glyph: c.artGlyph },
  }));
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  const row = await db.product.findFirst({
    where: { slug, status: "published" },
    include: productInclude,
  });
  return row ? mapProduct(row) : undefined;
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const rows = await db.product.findMany({
    where: { id: { in: ids }, status: "published" },
    include: productInclude,
  });
  return rows.map(mapProduct);
}

export async function getBestSellers(): Promise<Product[]> {
  const rows = await db.product.findMany({
    where: { status: "published" },
    include: productInclude,
    orderBy: { ratingCount: "desc" },
    take: 8,
  });
  return rows.map(mapProduct);
}

export async function searchProducts(options: {
  q?: string;
  cat?: string;
  tri?: SortKey;
}): Promise<Product[]> {
  const q = options.q?.trim();
  const rows = await db.product.findMany({
    where: {
      status: "published",
      ...(options.cat ? { category: { slug: options.cat } } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
              { category: { title: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: productInclude,
    orderBy:
      options.tri === "prix-asc"
        ? { priceEur: "asc" }
        : options.tri === "prix-desc"
          ? { priceEur: "desc" }
          : options.tri === "note"
            ? { ratingAvg: "desc" }
            : options.tri === "nouveaute"
              ? [{ isNew: "desc" }, { createdAt: "desc" }]
              : { createdAt: "asc" },
  });
  return rows.map(mapProduct);
}

/** Recalcule l'agrégat d'avis d'un produit (appelé à chaque avis posté). */
export async function refreshProductRating(productId: string): Promise<void> {
  const agg = await db.review.aggregate({
    where: { productId },
    _avg: { stars: true },
    _count: true,
  });
  await db.product.update({
    where: { id: productId },
    data: { ratingAvg: agg._avg.stars ?? 0, ratingCount: agg._count },
  });
}
