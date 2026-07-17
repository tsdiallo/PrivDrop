import { NextRequest, NextResponse } from "next/server";
import { hasRole } from "@/lib/admin-auth";
import { adminCreateProduct } from "@/lib/catalog-admin";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { upsertProductLink } from "@/lib/suppliers";
import { importInputSchema } from "@/lib/validation/supplier";

// Import semi-automatique depuis une URL fournisseur : crée le produit
// (brouillon par défaut) + le lien de sourcing en une opération. Quand les
// clés API fournisseurs seront configurées, ce même endpoint pré-remplira
// les champs depuis l'API au lieu de la saisie manuelle.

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
  const parsed = importInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 },
    );
  }
  const input = parsed.data;

  const supplier = await db.supplier.findUnique({ where: { id: input.supplierId } });
  if (!supplier) {
    return NextResponse.json({ error: "Fournisseur inconnu" }, { status: 400 });
  }

  try {
    const art = artByCategory[input.categorySlug] ?? artByCategory["maison-cuisine"];
    const product = await adminCreateProduct({
      title: input.title,
      slug: "",
      status: input.publish ? "published" : "draft",
      categorySlug: input.categorySlug,
      priceEur: input.priceEur,
      compareAtEur: null,
      availability: "in_stock",
      isNew: true,
      shortDescription: "",
      description: input.description,
      seoTitle: null,
      seoDescription: null,
      art,
      images: input.images,
      variants: input.variants.map((title) => ({
        title,
        sku: null,
        priceEur: null,
        availability: "in_stock" as const,
      })),
    });

    await upsertProductLink(product.id, {
      supplierId: input.supplierId,
      url: input.url,
      supplierSku: input.supplierSku,
      costEur: input.costEur,
      shippingCostEur: input.shippingCostEur,
      leadTimeDays: input.leadTimeDays,
      moq: 1,
      variantMapping: {},
      notes: "Importé depuis l'assistant",
      isPrimary: true,
    });

    await logAudit({
      action: "import",
      entity: "product",
      entityId: product.id,
      summary: `Import fournisseur : ${input.title} (coût ${input.costEur} €, vente ${input.priceEur} €)`,
      after: input,
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Import impossible" },
      { status: 400 },
    );
  }
}
