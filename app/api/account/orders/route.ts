import { NextRequest, NextResponse } from "next/server";
import { listOrders } from "@/lib/orders-server";
import { getSessionUser } from "@/lib/users-server";

// Commandes du client connecté : celles passées connecté (userId) et celles
// passées en invité avec le même e-mail, pour qu'elles le suivent après
// création du compte.

export async function GET(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const orders = (await listOrders())
    .filter((o) => o.userId === user.id || o.customer.email.toLowerCase() === user.email)
    // Les notes internes de l'admin ne sortent jamais vers le client ;
    // idem pour ses annotations sur les retours.
    .map((full) => {
      const { internalNotes, ...order } = full;
      void internalNotes;
      return order;
    })
    .map((order) => ({
      ...order,
      returnRequest: order.returnRequest
        ? {
            status: order.returnRequest.status,
            reason: order.returnRequest.reason,
            createdAt: order.returnRequest.createdAt,
          }
        : null,
    }));
  return NextResponse.json({ orders });
}
