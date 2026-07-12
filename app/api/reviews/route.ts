import { NextRequest, NextResponse } from "next/server";
import { getProductsByIds } from "@/lib/catalog";
import { hasVerifiedPurchase, listReviews, upsertReview } from "@/lib/reviews-server";
import { getSessionUser } from "@/lib/users-server";

// GET  /api/reviews?productId=… : avis publics d'un produit.
// POST /api/reviews : dépose (ou remplace) l'avis du client connecté.

async function productExists(productId: string): Promise<boolean> {
  return (await getProductsByIds([productId])).length > 0;
}

export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get("productId") ?? "";
  if (!(await productExists(productId))) {
    return NextResponse.json({ error: "Produit inconnu" }, { status: 400 });
  }
  const user = await getSessionUser(request);
  const reviews = await listReviews(productId);
  return NextResponse.json({
    reviews,
    myUserId: user?.id ?? null,
  });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Connecte-toi pour laisser un avis" }, { status: 401 });
  }

  let payload: { productId?: string; stars?: number; text?: string };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }

  const productId = payload.productId ?? "";
  const stars = Number(payload.stars);
  const text = payload.text?.trim() ?? "";

  if (!(await productExists(productId))) {
    return NextResponse.json({ error: "Produit inconnu" }, { status: 400 });
  }
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return NextResponse.json({ error: "Note invalide (1 à 5 étoiles)" }, { status: 400 });
  }
  if (text.length < 10) {
    return NextResponse.json(
      { error: "Raconte ton expérience en quelques mots (10 caractères min.)" },
      { status: 400 },
    );
  }
  if (text.length > 2000) {
    return NextResponse.json({ error: "Avis trop long (2000 caractères max.)" }, { status: 400 });
  }

  await upsertReview({
    productId,
    userId: user.id,
    userName: user.name,
    stars,
    text,
    verified: await hasVerifiedPurchase(user.id, user.email, productId),
  });

  return NextResponse.json(
    { reviews: await listReviews(productId), myUserId: user.id },
    { status: 201 },
  );
}
