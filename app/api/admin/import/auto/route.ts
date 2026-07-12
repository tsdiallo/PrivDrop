import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/admin-auth";
import { adminCreateProduct } from "@/lib/catalog-admin";
import { logAudit } from "@/lib/audit";
import { fetchSupplierProduct } from "@/lib/connectors";
import { db } from "@/lib/db";
import { getPricingRules, suggestPrice } from "@/lib/pricing";
import { upsertProductLink } from "@/lib/suppliers";
import { z } from "zod";

// Import AUTOMATIQUE : une liste d'URLs fournisseur → un brouillon par URL,
// entièrement pré-rempli par le connecteur (titre, coût, images, variantes),
// prix de vente = coût × markup. Les URLs sans connecteur ou en échec sont
// rapportées, jamais créées à moitié.

const schema = z.object({
  urls: z.array(z.string().url()).min(1, "Au moins une URL").max(20, "20 URLs max par lot"),
  supplierId: z.string().min(1, "Fournisseur requis"),
  categorySlug: z.string().min(1, "Catégorie requise"),
  publish: z.boolean().default(false),
});

const artByCategory: Record<string, { from: string; to: string; glyph: string }> = {
  figurines: { from: "#3b0d15", to: "#111013", glyph: "像" },
  vetements: { from: "#1d1b2e", to: "#111013", glyph: "衣" },
  katanas: { from: "#2e2410", to: "#111013", glyph: "刀" },
  accessoires: { from: "#0f2320", to: "#111013", glyph: "品" },
};

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 },
    );
  }
  const { urls, supplierId, categorySlug, publish } = parsed.data;

  const supplier = await db.supplier.findUnique({ where: { id: supplierId } });
  if (!supplier) return NextResponse.json({ error: "Fournisseur inconnu" }, { status: 400 });
  const category = await db.category.findUnique({ where: { slug: categorySlug } });
  if (!category) return NextResponse.json({ error: "Catégorie inconnue" }, { status: 400 });

  const rules = await getPricingRules();
  const results: { url: string; ok: boolean; detail: string; productId?: string }[] = [];

  for (const url of urls) {
    const fetched = await fetchSupplierProduct(url);
    if (!fetched.ok) {
      results.push({ url, ok: false, detail: `${fetched.source} : ${fetched.reason}` });
      continue;
    }
    const p = fetched.prefill;
    if (!p.title || p.costEur === null) {
      results.push({ url, ok: false, detail: "Titre ou coût absent de la réponse fournisseur" });
      continue;
    }
    try {
      const priceEur = suggestPrice(p.costEur, rules.markup);
      const art = artByCategory[categorySlug] ?? artByCategory.accessoires;
      const product = await adminCreateProduct({
        title: p.title.slice(0, 200),
        slug: "",
        status: publish ? "published" : "draft",
        categorySlug,
        priceEur,
        compareAtEur: null,
        availability: "in_stock",
        isNew: true,
        shortDescription: "",
        description:
          p.description.slice(0, 5000) ||
          "Description à rédiger avant publication (import automatique).",
        seoTitle: null,
        seoDescription: null,
        art,
        images: p.images.map((imgUrl) => ({ url: imgUrl, alt: p.title.slice(0, 200) })),
        variants: p.variants.map((title) => ({
          title,
          sku: null,
          priceEur: null,
          availability: "in_stock" as const,
        })),
      });
      await upsertProductLink(product.id, {
        supplierId,
        url,
        supplierSku: p.supplierSku,
        costEur: p.costEur,
        shippingCostEur: 0,
        leadTimeDays: supplier.leadTimeDays,
        moq: 1,
        variantMapping: {},
        notes: `Import automatique — ${p.note}`,
        isPrimary: true,
      });
      await logAudit({
        action: "import",
        entity: "product",
        entityId: product.id,
        summary: `Import auto : ${p.title.slice(0, 80)} (coût ${p.costEur} €, vente ${priceEur} €)`,
      });
      results.push({
        url,
        ok: true,
        detail: `Créé ${publish ? "et publié" : "en brouillon"} — coût ${p.costEur} €, vente ${priceEur} €`,
        productId: product.id,
      });
    } catch (err) {
      results.push({
        url,
        ok: false,
        detail: err instanceof Error ? err.message : "Création impossible",
      });
    }
  }

  return NextResponse.json({ results });
}
