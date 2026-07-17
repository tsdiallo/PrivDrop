import { NextRequest, NextResponse } from "next/server";
import { hasRole } from "@/lib/admin-auth";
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
  "high-tech": { from: "#dfe9e6", to: "#ffffff", glyph: "HT" },
  electromenager: { from: "#eef0eb", to: "#ffffff", glyph: "EL" },
  "maison-cuisine": { from: "#ece7df", to: "#ffffff", glyph: "MC" },
  "mode-beaute": { from: "#eee3e3", to: "#ffffff", glyph: "MB" },
  "sport-loisirs": { from: "#e3e9df", to: "#ffffff", glyph: "SP" },
  "auto-moto": { from: "#e5e8ea", to: "#ffffff", glyph: "AM" },
  "bricolage-jardin": { from: "#e5eadf", to: "#ffffff", glyph: "BJ" },
  "jeux-video": { from: "#e6e4ed", to: "#ffffff", glyph: "JV" },
  "jouets-puericulture": { from: "#f0e7dc", to: "#ffffff", glyph: "JP" },
  "livres-papeterie": { from: "#e8e3dc", to: "#ffffff", glyph: "LP" },
  "epicerie-boissons": { from: "#eee7d8", to: "#ffffff", glyph: "EB" },
  animalerie: { from: "#e7e2da", to: "#ffffff", glyph: "AN" },
  "bagagerie-voyage": { from: "#dfe8e8", to: "#ffffff", glyph: "BV" },
  "sante-hygiene": { from: "#e8ece7", to: "#ffffff", glyph: "SH" },
};

export async function POST(request: NextRequest) {
  if (!(await hasRole(request, "manager"))) {
    return NextResponse.json({ error: "Rôle manager requis" }, { status: 403 });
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
      const art = artByCategory[categorySlug] ?? artByCategory["maison-cuisine"];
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
