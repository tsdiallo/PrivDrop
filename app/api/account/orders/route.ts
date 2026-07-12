import { NextRequest, NextResponse } from "next/server";
import { listOrders } from "@/lib/orders-server";
import { getSessionUser } from "@/lib/users-server";

// Commandes du client connecté : celles passées connecté (userId) et celles
// passées en invité avec le même e-mail, pour qu'elles le suivent après
// création du compte.

export async function GET(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const orders = (await listOrders()).filter(
    (o) => o.userId === user.id || o.customer.email.toLowerCase() === user.email,
  );
  return NextResponse.json({ orders });
}
