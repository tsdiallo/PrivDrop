import { NextRequest, NextResponse } from "next/server";
import { getProductsByIds } from "@/lib/catalog";
import { getSessionUser, toggleWishlist } from "@/lib/users-server";

// Liste d'envies : POST bascule un produit (ajout s'il est absent, retrait sinon).

export async function POST(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  let productId = "";
  try {
    productId = ((await request.json()) as { productId?: string }).productId ?? "";
  } catch {
    /* → 400 plus bas */
  }
  if ((await getProductsByIds([productId])).length === 0) {
    return NextResponse.json({ error: "Produit inconnu" }, { status: 400 });
  }

  const publicUser = await toggleWishlist(user.id, productId);
  return NextResponse.json({ user: publicUser });
}
