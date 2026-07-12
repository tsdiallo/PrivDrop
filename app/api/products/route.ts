import { NextRequest, NextResponse } from "next/server";
import { getProduct, getProductsByIds } from "@/lib/catalog";

// Lecture publique du catalogue (produits publiés uniquement).
// ?ids=a,b,c  → panier, favoris, historique de commandes
// ?slug=x     → fiche produit côté client si besoin

export async function GET(request: NextRequest) {
  const ids = request.nextUrl.searchParams.get("ids");
  const slug = request.nextUrl.searchParams.get("slug");

  if (slug) {
    const product = await getProduct(slug);
    return NextResponse.json({ products: product ? [product] : [] });
  }
  if (ids) {
    const list = ids.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 100);
    return NextResponse.json({ products: await getProductsByIds(list) });
  }
  return NextResponse.json({ error: "Paramètre ids ou slug requis" }, { status: 400 });
}
