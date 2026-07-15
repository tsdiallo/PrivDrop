import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOrderByReference } from "@/lib/orders-server";
import { getSessionUser } from "@/lib/users-server";

const schema = z
  .object({
    reference: z.string().trim().min(8).max(100),
    email: z.string().trim().email().max(254).optional(),
  })
  .strict();

/**
 * Statut minimal d'une commande pour la page de retour du prestataire.
 * Aucune donnée personnelle ni ligne de commande n'est exposée.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Référence ou e-mail invalide" }, { status: 400 });
  }

  const order = await getOrderByReference(parsed.data.reference);
  if (!order) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  const user = await getSessionUser(request);
  const requestedEmail = parsed.data.email?.toLowerCase();
  const ownsOrder =
    (user !== undefined &&
      (order.userId === user.id || order.customer.email.toLowerCase() === user.email)) ||
    (requestedEmail !== undefined && order.customer.email.toLowerCase() === requestedEmail);

  if (!ownsOrder) {
    // Même réponse que pour une référence absente : pas d'oracle sur les commandes.
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  return NextResponse.json({
    status: order.status,
    demo: order.demo,
    updatedAt: order.updatedAt,
  });
}
