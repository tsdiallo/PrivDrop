import { NextRequest, NextResponse } from "next/server";
import { getOrderByReference, updateOrder } from "@/lib/orders-server";
import { sendOrderPaidEmail } from "@/lib/emails";
import { getSecret } from "@/lib/settings";

// Webhook CinetPay (notify_url) : à la notification, on ne fait JAMAIS
// confiance au corps reçu — on revérifie le statut de la transaction
// auprès de l'API CinetPay avant de marquer la commande payée.

export async function POST(request: NextRequest) {
  const [apiKey, siteId] = await Promise.all([
    getSecret("CINETPAY_API_KEY"),
    getSecret("CINETPAY_SITE_ID"),
  ]);
  if (!apiKey || !siteId) {
    return NextResponse.json(
      { error: "Clés CinetPay non configurées (Back office → Intégrations API)" },
      { status: 503 },
    );
  }

  // CinetPay notifie en x-www-form-urlencoded (cpm_trans_id = notre référence).
  let reference: string | null = null;
  try {
    const form = await request.formData();
    reference = (form.get("cpm_trans_id") as string | null) ?? null;
  } catch {
    /* corps illisible → 400 plus bas */
  }
  const order = reference ? await getOrderByReference(reference) : undefined;
  if (!reference || !order) {
    return NextResponse.json({ error: "Transaction inconnue" }, { status: 400 });
  }
  // Notification relivrable : ne toucher qu'aux commandes encore en attente.
  if (order.status !== "pending") {
    return NextResponse.json({ received: true });
  }

  const res = await fetch("https://api-checkout.cinetpay.com/v2/payment/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apikey: apiKey, site_id: siteId, transaction_id: reference }),
  });
  if (!res.ok) {
    return NextResponse.json({ error: "Vérification CinetPay indisponible" }, { status: 502 });
  }
  const check = (await res.json()) as { code?: string; data?: { status?: string } };

  if (check.code === "00" && check.data?.status === "ACCEPTED") {
    const paid = await updateOrder(reference, { status: "paid" });
    if (paid) void sendOrderPaidEmail(paid).catch(() => undefined);
  } else if (check.data?.status === "REFUSED") {
    await updateOrder(reference, { status: "cancelled" });
  }
  // WAITING_FOR_CUSTOMER et autres statuts intermédiaires : on ne change rien,
  // CinetPay renverra une notification finale.

  return NextResponse.json({ received: true });
}
