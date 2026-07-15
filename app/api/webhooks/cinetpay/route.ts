import { NextRequest, NextResponse } from "next/server";
import { cancelPendingOrder, markOrderPaid } from "@/lib/orders-server";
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
    const value = form.get("cpm_trans_id");
    reference = typeof value === "string" ? value : null;
  } catch {
    /* corps illisible → 400 plus bas */
  }
  if (!reference) {
    return NextResponse.json({ error: "Transaction inconnue" }, { status: 400 });
  }

  let res: Response;
  try {
    res = await fetch("https://api-checkout.cinetpay.com/v2/payment/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apikey: apiKey, site_id: siteId, transaction_id: reference }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    console.error("CinetPay status check:", error);
    return NextResponse.json({ error: "Vérification CinetPay indisponible" }, { status: 502 });
  }
  if (!res.ok) {
    return NextResponse.json({ error: "Vérification CinetPay indisponible" }, { status: 502 });
  }

  let check: { code?: string; data?: { status?: string } };
  try {
    check = (await res.json()) as typeof check;
  } catch {
    return NextResponse.json({ error: "Réponse CinetPay invalide" }, { status: 502 });
  }

  if (check.code === "00" && check.data?.status === "ACCEPTED") {
    const paid = await markOrderPaid(reference);
    if (paid) void sendOrderPaidEmail(paid).catch(() => undefined);
  } else if (check.data?.status === "REFUSED") {
    await cancelPendingOrder(reference);
  }
  // WAITING_FOR_CUSTOMER et autres statuts intermédiaires : on ne change rien,
  // CinetPay renverra une notification finale.

  return NextResponse.json({ received: true });
}
