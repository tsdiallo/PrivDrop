import { NextRequest, NextResponse } from "next/server";
import { getProductsByIds } from "@/lib/catalog";
import { checkCoupon } from "@/lib/coupons";
import { effectivePrice } from "@/lib/products";

// Validation d'un code promo pour le panier courant. Le sous-total est
// recalculé côté serveur depuis les identifiants produit — jamais depuis un
// montant envoyé par le client.

export async function POST(request: NextRequest) {
  let payload: {
    code?: string;
    lines?: { productId: string; variantId?: string | null; qty: number }[];
  };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  if (!payload.code || !Array.isArray(payload.lines) || payload.lines.length === 0) {
    return NextResponse.json({ error: "Code ou panier manquant" }, { status: 400 });
  }

  const products = await getProductsByIds(payload.lines.map((l) => l.productId));
  const byId = new Map(products.map((p) => [p.id, p]));
  let subtotal = 0;
  for (const l of payload.lines) {
    const product = byId.get(l.productId);
    if (!product || !Number.isInteger(l.qty) || l.qty < 1) continue;
    subtotal += effectivePrice(product, l.variantId ?? null) * l.qty;
  }

  return NextResponse.json({ result: await checkCoupon(payload.code, subtotal) });
}
