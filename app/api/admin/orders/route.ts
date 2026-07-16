import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { logAudit } from "@/lib/audit";
import { sendOrderPaidEmail, sendOrderShippedEmail } from "@/lib/emails";
import { updateOrderAsAdmin } from "@/lib/order-admin";
import { listOrders, type OrderStatus } from "@/lib/orders-server";

const STATUSES: OrderStatus[] = ["pending", "paid", "shipped", "delivered", "cancelled"];

export async function GET(request: NextRequest) {
  const session = await getAdminSession(request);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  return NextResponse.json({ orders: await listOrders() });
}

export async function PATCH(request: NextRequest) {
  const session = await getAdminSession(request);
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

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
  if (typeof payload.tracking === "string") patch.tracking = payload.tracking.trim().slice(0, 200);
  if (typeof payload.internalNotes === "string") {
    patch.internalNotes = payload.internalNotes.trim().slice(0, 2000);
  }

  const result = await updateOrderAsAdmin(payload.reference, patch, session.role);
  if (result.kind === "missing") {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }
  if (result.kind === "forbidden") {
    return NextResponse.json(
      { error: "Ce changement de statut nécessite le rôle manager ou owner" },
      { status: 403 },
    );
  }
  if (result.kind === "invalid-transition") {
    return NextResponse.json({ error: "Transition de statut interdite" }, { status: 409 });
  }

  if (result.paidNow || (patch.status === "paid" && result.order.status === "paid")) {
    await sendOrderPaidEmail(result.order);
  }
  if (result.shippedNow || (patch.status === "shipped" && result.order.status === "shipped")) {
    await sendOrderShippedEmail(result.order);
  }

  await logAudit({
    actor: session.adminId ?? session.name,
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
