import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/admin-auth";
import { logAudit } from "@/lib/audit";
import { listOrders, updateReturnRequest, type ReturnStatus } from "@/lib/orders-server";

// Traitement des retours par l'admin : approuver, refuser, marquer remboursé.

const STATUSES: ReturnStatus[] = ["requested", "approved", "refused", "refunded"];

export async function PATCH(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  let payload: { id?: string; status?: ReturnStatus; adminNotes?: string };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }
  if (!payload.id) return NextResponse.json({ error: "Identifiant manquant" }, { status: 400 });
  if (payload.status && !STATUSES.includes(payload.status)) {
    return NextResponse.json({ error: "Statut de retour inconnu" }, { status: 400 });
  }

  const ok = await updateReturnRequest(payload.id, {
    ...(payload.status ? { status: payload.status } : {}),
    ...(typeof payload.adminNotes === "string"
      ? { adminNotes: payload.adminNotes.trim().slice(0, 2000) }
      : {}),
  });
  if (!ok) return NextResponse.json({ error: "Demande introuvable" }, { status: 404 });

  await logAudit({
    action: "status",
    entity: "order",
    entityId: payload.id,
    summary: `Retour ${payload.id.slice(0, 8)} : ${payload.status ?? "notes mises à jour"}`,
    after: payload,
  });
  return NextResponse.json({ orders: await listOrders() });
}
