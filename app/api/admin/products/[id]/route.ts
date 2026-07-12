import { NextRequest, NextResponse } from "next/server";
import { hasRole, isAuthenticated } from "@/lib/admin-auth";
import {
  adminArchiveProduct,
  adminGetProduct,
  adminUpdateProduct,
} from "@/lib/catalog-admin";
import { productInputSchema } from "@/lib/validation/product";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, ctx: Ctx) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const product = await adminGetProduct(id);
  if (!product) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  return NextResponse.json({ product });
}

export async function PUT(request: NextRequest, ctx: Ctx) {
  if (!(await hasRole(request, "manager"))) {
    return NextResponse.json({ error: "Rôle manager requis" }, { status: 403 });
  }
  const { id } = await ctx.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 },
    );
  }
  try {
    const product = await adminUpdateProduct(id, parsed.data);
    if (!product) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
    return NextResponse.json({ product });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Mise à jour impossible" },
      { status: 400 },
    );
  }
}

// Suppression = archivage : le produit disparaît de la boutique mais reste
// référencé par les commandes passées. Restauration via PUT status=published.
export async function DELETE(request: NextRequest, ctx: Ctx) {
  if (!(await hasRole(request, "manager"))) {
    return NextResponse.json({ error: "Rôle manager requis" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const ok = await adminArchiveProduct(id);
  if (!ok) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
