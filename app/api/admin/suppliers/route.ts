import { NextRequest, NextResponse } from "next/server";
import { hasRole, isAuthenticated } from "@/lib/admin-auth";
import { getPricingRules, savePricingRules } from "@/lib/pricing";
import { createSupplier, listSuppliers, updateSupplier } from "@/lib/suppliers";
import { logAudit } from "@/lib/audit";
import { pricingRulesSchema, supplierInputSchema } from "@/lib/validation/supplier";

export async function GET(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const [suppliers, pricing] = await Promise.all([listSuppliers(), getPricingRules()]);
  return NextResponse.json({ suppliers, pricing });
}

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
  const parsed = supplierInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 },
    );
  }
  await createSupplier(parsed.data);
  return NextResponse.json({ suppliers: await listSuppliers() }, { status: 201 });
}

// PUT { id, ...fournisseur } ou PUT { pricing: { markup, minMarginPct } }
export async function PUT(request: NextRequest) {
  if (!(await hasRole(request, "manager"))) {
    return NextResponse.json({ error: "Rôle manager requis" }, { status: 403 });
  }
  let body: { id?: string; pricing?: unknown } & Record<string, unknown>;
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }

  if (body.pricing !== undefined) {
    const parsed = pricingRulesSchema.safeParse(body.pricing);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Règles invalides" },
        { status: 400 },
      );
    }
    await savePricingRules(parsed.data);
    await logAudit({
      action: "settings",
      entity: "settings",
      entityId: "pricing",
      summary: `Règles de prix : markup ×${parsed.data.markup}, marge min ${parsed.data.minMarginPct} %`,
      after: parsed.data,
    });
    return NextResponse.json({ pricing: await getPricingRules() });
  }

  const parsed = supplierInputSchema.safeParse(body);
  if (!parsed.success || !body.id) {
    return NextResponse.json(
      { error: parsed.success ? "Identifiant manquant" : (parsed.error?.issues[0]?.message ?? "Données invalides") },
      { status: 400 },
    );
  }
  const updated = await updateSupplier(String(body.id), parsed.data);
  if (!updated) return NextResponse.json({ error: "Fournisseur introuvable" }, { status: 404 });
  return NextResponse.json({ suppliers: await listSuppliers() });
}
