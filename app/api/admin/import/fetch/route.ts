import { NextRequest, NextResponse } from "next/server";
import { hasRole } from "@/lib/admin-auth";
import { fetchSupplierProduct } from "@/lib/connectors";

// Pré-remplissage de l'assistant d'import depuis l'API du fournisseur
// (connecteur choisi d'après le domaine de l'URL).

export async function POST(request: NextRequest) {
  if (!(await hasRole(request, "manager"))) {
    return NextResponse.json({ error: "Rôle manager requis" }, { status: 403 });
  }
  let url = "";
  try {
    url = ((await request.json()) as { url?: string }).url ?? "";
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  if (!url) return NextResponse.json({ error: "URL requise" }, { status: 400 });

  const result = await fetchSupplierProduct(url);
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
