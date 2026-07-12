import { NextRequest, NextResponse } from "next/server";
import { hasRole, isAuthenticated } from "@/lib/admin-auth";
import { db } from "@/lib/db";
import { deleteProductLink, listProductLinks, upsertProductLink } from "@/lib/suppliers";
import { linkInputSchema } from "@/lib/validation/supplier";

// Sourcing d'un produit : liens vers les fournisseurs (coûts, délais, mapping).

interface Ctx {
  params: Promise<{ id: string }>;
}

async function productExists(id: string) {
  return (await db.product.findUnique({ where: { id }, select: { id: true } })) !== null;
}

export async function GET(request: NextRequest, ctx: Ctx) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const { id } = await ctx.params;
  if (!(await productExists(id))) {
    return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  }
  return NextResponse.json({ links: await listProductLinks(id) });
}

export async function PUT(request: NextRequest, ctx: Ctx) {
  if (!(await hasRole(request, "manager"))) {
    return NextResponse.json({ error: "Rôle manager requis" }, { status: 403 });
  }
  const { id } = await ctx.params;
  if (!(await productExists(id))) {
    return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  const parsed = linkInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 },
    );
  }
  const supplier = await db.supplier.findUnique({ where: { id: parsed.data.supplierId } });
  if (!supplier) {
    return NextResponse.json({ error: "Fournisseur inconnu" }, { status: 400 });
  }
  return NextResponse.json({ links: await upsertProductLink(id, parsed.data) });
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  if (!(await hasRole(request, "manager"))) {
    return NextResponse.json({ error: "Rôle manager requis" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const linkId = request.nextUrl.searchParams.get("linkId");
  if (!linkId) return NextResponse.json({ error: "linkId requis" }, { status: 400 });
  const links = await deleteProductLink(id, linkId);
  if (!links) return NextResponse.json({ error: "Lien introuvable" }, { status: 404 });
  return NextResponse.json({ links });
}
