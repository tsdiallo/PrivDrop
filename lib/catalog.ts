// Accès catalogue côté serveur. Les composants manipulent des euros tandis
// que PostgreSQL conserve exclusivement les montants en centimes entiers.

import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { centsToEur } from "./money";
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
  if (row.compareAtCents && row.compareAtCents > row.priceCents) return "sale";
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
    priceEur: centsToEur(row.priceCents),
    compareAtEur: row.compareAtCents === null ? null : centsToEur(row.compareAtCents),
    availability: row.availability as Availability,
    badge: toBadge(row),
    shortDescription: row.shortDescription,
    description: row.description,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    rating: { stars: Math.round(row.ratingAvg * 10) / 10, count: row.ratingCount },
    art: { from: row.artFrom, to: row.artTo, glyph: row.artGlyph },
    images: row.images.map((image) => ({ url: image.url, alt: image.alt })),
    variants: row.variants.map((variant) => ({
      id: variant.id,
      title: variant.title,
      sku: variant.sku,
      priceEur: variant.priceCents === null ? null : centsToEur(variant.priceCents),
      availability: variant.availability as Availability,
    })),
  };
}

export async function getCategories(): Promise<Category[]> {
  const rows = await db.category.findMany({ orderBy: { position: "asc" } });
  return rows.map((category) => ({
    slug: category.slug,
    title: category.title,
    tagline: category.tagline,
    art: { from: category.artFrom, to: category.artTo, glyph: category.artGlyph },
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
              { title: { contains: q, mode: "insensitive" as const } },
              { description: { contains: q, mode: "insensitive" as const } },
              { category: { title: { contains: q, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    },
    include: productInclude,
    orderBy:
      options.tri === "prix-asc"
        ? { priceCents: "asc" }
        : options.tri === "prix-desc"
          ? { priceCents: "desc" }
          : options.tri === "note"
            ? { ratingAvg: "desc" }
            : options.tri === "nouveaute"
              ? [{ isNew: "desc" }, { createdAt: "desc" }]
              : { createdAt: "asc" },
  });
  return rows.map(mapProduct);
}

export async function refreshProductRating(productId: string): Promise<void> {
  const aggregate = await db.review.aggregate({
    where: { productId },
    _avg: { stars: true },
    _count: true,
  });
  await db.product.update({
    where: { id: productId },
    data: { ratingAvg: aggregate._avg.stars ?? 0, ratingCount: aggregate._count },
  });
}
