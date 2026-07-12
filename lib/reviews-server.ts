// Avis produits côté serveur (Prisma).
//
// Un avis par client et par produit (re-poster remplace l'ancien). Le badge
// « Achat vérifié » est calculé depuis le registre des commandes. Chaque
// écriture recalcule l'agrégat (ratingAvg/ratingCount) du produit.

import { db } from "./db";
import { refreshProductRating } from "./catalog";

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  stars: number;
  text: string;
  verified: boolean;
  createdAt: string;
}

export async function listReviews(productId: string): Promise<Review[]> {
  const rows = await db.review.findMany({
    where: { productId },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}

export async function hasVerifiedPurchase(userId: string, email: string, productId: string) {
  const order = await db.order.findFirst({
    where: {
      OR: [{ userId }, { custEmail: email.toLowerCase() }],
      status: { in: ["paid", "shipped", "delivered"] },
      items: { some: { productId } },
    },
  });
  return order !== null;
}

export async function upsertReview(
  input: Omit<Review, "id" | "createdAt">,
): Promise<Review> {
  const row = await db.review.upsert({
    where: { productId_userId: { productId: input.productId, userId: input.userId } },
    update: {
      stars: input.stars,
      text: input.text,
      verified: input.verified,
      userName: input.userName,
      createdAt: new Date(),
    },
    create: input,
  });
  await refreshProductRating(input.productId);
  return { ...row, createdAt: row.createdAt.toISOString() };
}
