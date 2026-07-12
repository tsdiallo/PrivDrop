import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasRole, isAuthenticated } from "@/lib/admin-auth";
import { logAudit } from "@/lib/audit";
import { getShopConfig, saveShopConfig } from "@/lib/shop-config";

const schema = z.object({
  shippingEur: z.number().min(0).max(500),
  freeShippingThresholdEur: z.number().min(0).max(10000),
  deliveryEstimate: z.string().trim().min(3).max(200),
});

export async function GET(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  return NextResponse.json({ config: await getShopConfig() });
}

export async function PUT(request: NextRequest) {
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
  await saveShopConfig(parsed.data);
  await logAudit({
    action: "settings",
    entity: "settings",
    entityId: "shop-config",
    summary: `Paramètres boutique : port ${parsed.data.shippingEur} €, offert dès ${parsed.data.freeShippingThresholdEur} €`,
    after: parsed.data,
  });
  return NextResponse.json({ config: await getShopConfig() });
}
