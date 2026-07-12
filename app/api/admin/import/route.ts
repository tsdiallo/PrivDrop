import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/admin-auth";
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
    const art = artByCategory[input.categorySlug] ?? artByCategory.accessoires;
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
