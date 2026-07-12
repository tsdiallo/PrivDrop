import { NextRequest, NextResponse } from "next/server";
import { products } from "@/lib/products";
import { getSessionUser, toPublicUser, updateUser } from "@/lib/users-server";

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
  if (!products.some((p) => p.id === productId)) {
    return NextResponse.json({ error: "Produit inconnu" }, { status: 400 });
  }

  const updated = await updateUser(user.id, (u) => {
    u.wishlist = u.wishlist.includes(productId)
      ? u.wishlist.filter((id) => id !== productId)
      : [...u.wishlist, productId];
  });
  return NextResponse.json({ user: toPublicUser(updated!) });
}
