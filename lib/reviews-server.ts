// Avis produits côté serveur (data/reviews.json, hors git).
//
// Un avis par client et par produit (re-poster remplace l'ancien). Le badge
// « Achat vérifié » est calculé depuis le registre des commandes : le client
// a une commande payée/expédiée/livrée contenant le produit.

import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { listOrders } from "./orders-server";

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

const DATA_FILE = path.join(process.cwd(), "data", "reviews.json");

async function readAll(): Promise<Review[]> {
  try {
    return JSON.parse(await fs.readFile(DATA_FILE, "utf8")) as Review[];
  } catch {
    return [];
  }
}

async function writeAll(reviews: Review[]): Promise<void> {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(reviews, null, 2), "utf8");
}

export async function listReviews(productId: string): Promise<Review[]> {
  return (await readAll())
    .filter((r) => r.productId === productId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function hasVerifiedPurchase(userId: string, email: string, productId: string) {
  const orders = await listOrders();
  return orders.some(
    (o) =>
      (o.userId === userId || o.customer.email.toLowerCase() === email) &&
      o.status !== "pending" &&
      o.status !== "cancelled" &&
      o.lines.some((l) => l.productId === productId),
  );
}

export async function upsertReview(
  input: Omit<Review, "id" | "createdAt">,
): Promise<Review> {
  const reviews = await readAll();
  const review: Review = {
    ...input,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  await writeAll([
    review,
    ...reviews.filter((r) => !(r.productId === input.productId && r.userId === input.userId)),
  ]);
  return review;
}
