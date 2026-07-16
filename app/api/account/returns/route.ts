import { NextRequest, NextResponse } from "next/server";
import { createReturnRequest, getOrderByReference } from "@/lib/orders-server";
import { logAudit } from "@/lib/audit";
import { getSessionUser } from "@/lib/users-server";

export async function POST(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  let payload: { reference?: string; reason?: string };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  const reason = payload.reason?.trim() ?? "";
  if (!payload.reference || reason.length < 10 || reason.length > 2000) {
    return NextResponse.json(
      { error: "Explique la raison du retour (10 caractères minimum)" },
      { status: 400 },
    );
  }

  const order = await getOrderByReference(payload.reference);
  if (
    !order ||
    (order.userId !== user.id && order.customer.email.toLowerCase() !== user.email.toLowerCase())
  ) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  const result = await createReturnRequest(order.reference, reason);
  if (result.kind === "missing") {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }
  if (result.kind === "not-delivered") {
    return NextResponse.json(
      { error: "Un retour peut être demandé uniquement après la livraison" },
      { status: 409 },
    );
  }
  if (result.kind === "expired") {
    return NextResponse.json(
      { error: "Le délai de retour de 30 jours après livraison est dépassé" },
      { status: 409 },
    );
  }
  if (result.kind === "duplicate") {
    return NextResponse.json(
      { error: "Une demande de retour est déjà en cours sur cette commande" },
      { status: 409 },
    );
  }

  await logAudit({
    action: "create",
    entity: "order",
    entityId: order.reference,
    summary: `Demande de retour client sur ${order.reference}`,
    after: { reason },
  });
  return NextResponse.json({ returnRequest: result.request }, { status: 201 });
}
