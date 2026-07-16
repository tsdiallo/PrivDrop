// Gestion du catalogue côté back office (CRUD complet, brouillons inclus).

import { db } from "./db";
import { logAudit } from "./audit";
import { centsToEur, eurToCents } from "./money";
import { getPricingRules, marginPct } from "./pricing";
import { primaryCostByProduct } from "./suppliers";
import type { ProductInput } from "./validation/product";

export interface AdminProductSummary {
  id: string;
  slug: string;
  title: string;
  status: string;
  category: string;
  priceEur: number;
  compareAtEur: number | null;
  availability: string;
  isNew: boolean;
  variantCount: number;
  ratingCount: number;
  updatedAt: string;
  costEur: number | null;
  marginPct: number | null;
  marginAlert: boolean;
}

export interface AdminProduct extends Omit<ProductInput, "variants"> {
  id: string;
  variants: {
    id: string;
    title: string;
    sku: string | null;
    priceEur: number | null;
    availability: string;
  }[];
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 120);
}

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  let candidate = base || "produit";
  for (let index = 0; index < 50; index += 1) {
    const existing = await db.product.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${index + 2}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function adminListProducts(): Promise<AdminProductSummary[]> {
  const [rows, costs, rules] = await Promise.all([
    db.product.findMany({
      include: { category: true, _count: { select: { variants: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    primaryCostByProduct(),
    getPricingRules(),
  ]);
  return rows.map((row) => {
    const cost = costs.get(row.id) ?? null;
    const priceEur = centsToEur(row.priceCents);
    const margin = marginPct(priceEur, cost);
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      status: row.status,
      category: row.category.title,
      priceEur,
      compareAtEur: row.compareAtCents === null ? null : centsToEur(row.compareAtCents),
      availability: row.availability,
      isNew: row.isNew,
      variantCount: row._count.variants,
      ratingCount: row.ratingCount,
      updatedAt: row.updatedAt.toISOString(),
      costEur: cost,
      marginPct: margin,
      marginAlert: row.status === "published" && margin !== null && margin < rules.minMarginPct,
    };
  });
}

export async function adminGetProduct(id: string): Promise<AdminProduct | undefined> {
  const row = await db.product.findUnique({
    where: { id },
    include: {
      category: true,
      variants: { orderBy: { position: "asc" } },
      images: { orderBy: { position: "asc" } },
    },
  });
  if (!row) return undefined;
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    status: row.status as AdminProduct["status"],
    categorySlug: row.category.slug,
    priceEur: centsToEur(row.priceCents),
    compareAtEur: row.compareAtCents === null ? null : centsToEur(row.compareAtCents),
    availability: row.availability as AdminProduct["availability"],
    isNew: row.isNew,
    shortDescription: row.shortDescription,
    description: row.description,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    art: { from: row.artFrom, to: row.artTo, glyph: row.artGlyph },
    images: row.images.map((image) => ({ url: image.url, alt: image.alt })),
    variants: row.variants.map((variant) => ({
      id: variant.id,
      title: variant.title,
      sku: variant.sku,
      priceEur: variant.priceCents === null ? null : centsToEur(variant.priceCents),
      availability: variant.availability,
    })),
  };
}

function baseData(input: ProductInput, categoryId: string) {
  return {
    title: input.title,
    status: input.status,
    categoryId,
    priceCents: eurToCents(input.priceEur),
    compareAtCents: input.compareAtEur === null ? null : eurToCents(input.compareAtEur),
    availability: input.availability,
    isNew: input.isNew,
    shortDescription: input.shortDescription,
    description: input.description,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    artFrom: input.art.from,
    artTo: input.art.to,
    artGlyph: input.art.glyph,
  };
}

async function requireCategory(slug: string) {
  const category = await db.category.findUnique({ where: { slug } });
  if (!category) throw new Error(`Catégorie inconnue : ${slug}`);
  return category;
}

export async function adminCreateProduct(input: ProductInput): Promise<AdminProduct> {
  const category = await requireCategory(input.categorySlug);
  const slug = await uniqueSlug(input.slug || slugify(input.title));
  const row = await db.product.create({
    data: {
      ...baseData(input, category.id),
      slug,
      images: {
        create: input.images.map((image, index) => ({
          url: image.url,
          alt: image.alt,
          position: index,
        })),
      },
      variants: {
        create: input.variants.map((variant, index) => ({
          title: variant.title,
          sku: variant.sku,
          priceCents: variant.priceEur === null ? null : eurToCents(variant.priceEur),
          availability: variant.availability,
          position: index,
        })),
      },
    },
  });
  await logAudit({
    action: "create",
    entity: "product",
    entityId: row.id,
    summary: `Produit créé : ${input.title} (${input.status})`,
    after: input,
  });
  return (await adminGetProduct(row.id))!;
}

export async function adminUpdateProduct(
  id: string,
  input: ProductInput,
): Promise<AdminProduct | undefined> {
  const existing = await db.product.findUnique({ where: { id } });
  if (!existing) return undefined;
  const category = await requireCategory(input.categorySlug);
  const slug = await uniqueSlug(input.slug || slugify(input.title), id);
  const keptIds = input.variants.filter((variant) => variant.id).map((variant) => variant.id!);

  await db.$transaction([
    db.product.update({ where: { id }, data: { ...baseData(input, category.id), slug } }),
    db.productImage.deleteMany({ where: { productId: id } }),
    db.productImage.createMany({
      data: input.images.map((image, index) => ({
        productId: id,
        url: image.url,
        alt: image.alt,
        position: index,
      })),
    }),
    db.productVariant.deleteMany({ where: { productId: id, id: { notIn: keptIds } } }),
    ...input.variants.map((variant, index) =>
      variant.id
        ? db.productVariant.update({
            where: { id: variant.id },
            data: {
              title: variant.title,
              sku: variant.sku,
              priceCents: variant.priceEur === null ? null : eurToCents(variant.priceEur),
              availability: variant.availability,
              position: index,
            },
          })
        : db.productVariant.create({
            data: {
              productId: id,
              title: variant.title,
              sku: variant.sku,
              priceCents: variant.priceEur === null ? null : eurToCents(variant.priceEur),
              availability: variant.availability,
              position: index,
            },
          }),
    ),
  ]);
  await logAudit({
    action: "update",
    entity: "product",
    entityId: id,
    summary: `Produit modifié : ${input.title} (${input.status})`,
    before: existing,
    after: input,
  });
  return adminGetProduct(id);
}

export async function adminArchiveProduct(id: string): Promise<boolean> {
  const existing = await db.product.findUnique({ where: { id } });
  if (!existing) return false;
  await db.product.update({ where: { id }, data: { status: "archived" } });
  await logAudit({
    action: "archive",
    entity: "product",
    entityId: id,
    summary: `Produit archivé : ${existing.title}`,
    before: existing,
  });
  return true;
}
