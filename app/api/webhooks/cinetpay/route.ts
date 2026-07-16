import { NextRequest, NextResponse } from "next/server";
import { cancelPendingOrder, confirmOrderPayment } from "@/lib/orders-server";
import { sendOrderPaidEmail } from "@/lib/emails";
import { getSecret } from "@/lib/settings";

export async function POST(request: NextRequest) {
  const [apiKey, siteId] = await Promise.all([
    getSecret("CINETPAY_API_KEY"),
    getSecret("CINETPAY_SITE_ID"),
  ]);
  if (!apiKey || !siteId) {
    return NextResponse.json({ error: "Clés CinetPay non configurées" }, { status: 503 });
  }

  let reference: string | null = null;
  try {
    const form = await request.formData();
    const value = form.get("cpm_trans_id") ?? form.get("transaction_id");
    reference = typeof value === "string" ? value.trim() : null;
  } catch {
    reference = null;
  }
  if (!reference) {
    return NextResponse.json({ error: "Transaction inconnue" }, { status: 400 });
  }

  let response: Response;
  try {
    response = await fetch("https://api-checkout.cinetpay.com/v2/payment/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apikey: apiKey, site_id: siteId, transaction_id: reference }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    console.error("CinetPay status check:", error);
    return NextResponse.json({ error: "Vérification CinetPay indisponible" }, { status: 502 });
  }
  if (!response.ok) {
    return NextResponse.json({ error: "Vérification CinetPay indisponible" }, { status: 502 });
  }

  let check: {
    code?: string;
    data?: {
      status?: string;
      amount?: string | number;
      currency?: string;
      operator_id?: string | null;
    };
  };
  try {
    check = (await response.json()) as typeof check;
  } catch {
    return NextResponse.json({ error: "Réponse CinetPay invalide" }, { status: 502 });
  }

  const status = check.data?.status;
  if (check.code === "00" && status === "ACCEPTED") {
    const amount = Number(check.data?.amount);
    const currency = check.data?.currency?.toUpperCase();
    if (!Number.isSafeInteger(amount) || !currency) {
      return NextResponse.json({ error: "Réponse CinetPay incomplète" }, { status: 502 });
    }
    const result = await confirmOrderPayment(reference, {
      provider: "cinetpay",
      externalEventId: `cinetpay:${reference}:accepted`,
      amount,
      currency,
      providerTransactionId: check.data?.operator_id ?? reference,
    });
    if (result.kind === "missing") {
      return NextResponse.json({ error: "Commande temporairement introuvable" }, { status: 503 });
    }
    if (result.kind === "mismatch") {
      console.error("CinetPay payment mismatch", { reference, reason: result.reason });
      return NextResponse.json({ error: result.reason }, { status: 400 });
    }
    if (result.kind === "paid" && result.shouldSendEmail) {
      await sendOrderPaidEmail(result.order);
    } else if (result.kind === "duplicate" && result.order?.status === "paid") {
      await sendOrderPaidEmail(result.order);
    }
  } else if (status === "REFUSED") {
    await cancelPendingOrder(reference);
  }

  return NextResponse.json({ received: true });
}
