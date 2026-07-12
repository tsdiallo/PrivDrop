// Gestion du catalogue côté back office (CRUD complet, brouillons inclus).

import { db } from "./db";
import { logAudit } from "./audit";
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
  /** Coût total du fournisseur principal (produit + port), null sans sourcing. */
  costEur: number | null;
  /** Marge en % du prix de vente, null sans sourcing. */
  marginPct: number | null;
  /** true si la marge est sous le seuil configuré. */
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
  for (let i = 0; i < 50; i += 1) {
    const existing = await db.product.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${i + 2}`;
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
  return rows.map((r) => {
    const cost = costs.get(r.id) ?? null;
    const margin = marginPct(r.priceEur, cost);
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      status: r.status,
      category: r.category.title,
      priceEur: r.priceEur,
      compareAtEur: r.compareAtEur,
      availability: r.availability,
      isNew: r.isNew,
      variantCount: r._count.variants,
      ratingCount: r.ratingCount,
      updatedAt: r.updatedAt.toISOString(),
      costEur: cost,
      marginPct: margin,
      marginAlert:
        r.status === "published" && margin !== null && margin < rules.minMarginPct,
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
    priceEur: row.priceEur,
    compareAtEur: row.compareAtEur,
    availability: row.availability as AdminProduct["availability"],
    isNew: row.isNew,
    shortDescription: row.shortDescription,
    description: row.description,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    art: { from: row.artFrom, to: row.artTo, glyph: row.artGlyph },
    images: row.images.map((i) => ({ url: i.url, alt: i.alt })),
    variants: row.variants.map((v) => ({
      id: v.id,
      title: v.title,
      sku: v.sku,
      priceEur: v.priceEur,
      availability: v.availability,
    })),
  };
}

function baseData(input: ProductInput, categoryId: string) {
  return {
    title: input.title,
    status: input.status,
    categoryId,
    priceEur: input.priceEur,
    compareAtEur: input.compareAtEur,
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
        create: input.images.map((img, i) => ({ url: img.url, alt: img.alt, position: i })),
      },
      variants: {
        create: input.variants.map((v, i) => ({
          title: v.title,
          sku: v.sku,
          priceEur: v.priceEur,
          availability: v.availability,
          position: i,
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

  // Variantes : mise à jour de celles qui portent un id (préserve les
  // références des paniers/commandes), création des nouvelles, suppression
  // de celles retirées du formulaire.
  const keptIds = input.variants.filter((v) => v.id).map((v) => v.id!);
  await db.$transaction([
    db.product.update({ where: { id }, data: { ...baseData(input, category.id), slug } }),
    db.productImage.deleteMany({ where: { productId: id } }),
    db.productImage.createMany({
      data: input.images.map((img, i) => ({
        productId: id,
        url: img.url,
        alt: img.alt,
        position: i,
      })),
    }),
    db.productVariant.deleteMany({ where: { productId: id, id: { notIn: keptIds } } }),
    ...input.variants.map((v, i) =>
      v.id
        ? db.productVariant.update({
            where: { id: v.id },
            data: {
              title: v.title,
              sku: v.sku,
              priceEur: v.priceEur,
              availability: v.availability,
              position: i,
            },
          })
        : db.productVariant.create({
            data: {
              productId: id,
              title: v.title,
              sku: v.sku,
              priceEur: v.priceEur,
              availability: v.availability,
              position: i,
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

/** Suppression = archivage (le produit disparaît de la boutique, pas des commandes). */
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
