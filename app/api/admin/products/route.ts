import { NextRequest, NextResponse } from "next/server";
import { hasRole, isAuthenticated } from "@/lib/admin-auth";
import { getCategories } from "@/lib/catalog";
import { adminCreateProduct, adminListProducts } from "@/lib/catalog-admin";
import { productInputSchema } from "@/lib/validation/product";

export async function GET(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const [products, categories] = await Promise.all([adminListProducts(), getCategories()]);
  return NextResponse.json({ products, categories });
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
  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 },
    );
  }
  try {
    const product = await adminCreateProduct(parsed.data);
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Création impossible" },
      { status: 400 },
    );
  }
}
