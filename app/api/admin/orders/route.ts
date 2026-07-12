import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/admin-auth";
import { logAudit } from "@/lib/audit";
import { listOrders, updateOrder, type OrderStatus } from "@/lib/orders-server";
import { sendOrderShippedEmail } from "@/lib/emails";

const STATUSES: OrderStatus[] = ["pending", "paid", "shipped", "delivered", "cancelled"];

export async function GET(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  return NextResponse.json({ orders: await listOrders() });
}

export async function PATCH(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  let payload: {
    reference?: string;
    status?: OrderStatus;
    tracking?: string;
    internalNotes?: string;
  };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  if (!payload.reference) {
    return NextResponse.json({ error: "Référence manquante" }, { status: 400 });
  }
  if (payload.status && !STATUSES.includes(payload.status)) {
    return NextResponse.json({ error: "Statut inconnu" }, { status: 400 });
  }

  const patch: { status?: OrderStatus; tracking?: string; internalNotes?: string } = {};
  if (payload.status) patch.status = payload.status;
  if (typeof payload.tracking === "string") patch.tracking = payload.tracking.trim();
  if (typeof payload.internalNotes === "string") {
    patch.internalNotes = payload.internalNotes.trim().slice(0, 2000);
  }

  const updated = await updateOrder(payload.reference, patch);
  if (!updated) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }
  if (patch.status === "shipped") {
    void sendOrderShippedEmail(updated).catch(() => undefined);
  }
  await logAudit({
    action: "status",
    entity: "order",
    entityId: payload.reference,
    summary: `Commande ${payload.reference} : ${[
      patch.status ? `statut → ${patch.status}` : null,
      patch.tracking ? `suivi ${patch.tracking}` : null,
    ]
      .filter(Boolean)
      .join(", ")}`,
    after: patch,
  });
  return NextResponse.json({ orders: await listOrders() });
}
