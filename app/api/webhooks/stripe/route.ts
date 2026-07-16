import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { cancelPendingOrder, confirmOrderPayment } from "@/lib/orders-server";
import { sendOrderPaidEmail } from "@/lib/emails";
import { getSecret } from "@/lib/settings";

const SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

export function verifyStripeSignature(payload: string, header: string, secret: string): boolean {
  let timestamp: string | undefined;
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const separator = part.indexOf("=");
    if (separator < 1) continue;
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (key === "t") timestamp = value;
    if (key === "v1") signatures.push(value);
  }
  if (!timestamp || signatures.length === 0) return false;
  const timestampSeconds = Number(timestamp);
  if (
    !Number.isFinite(timestampSeconds) ||
    Math.abs(Date.now() / 1000 - timestampSeconds) > SIGNATURE_TOLERANCE_SECONDS
  ) {
    return false;
  }
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  return signatures.some((signature) => {
    if (!/^[a-f\d]{64}$/i.test(signature)) return false;
    const candidate = Buffer.from(signature, "hex");
    return candidate.length === expectedBuffer.length && timingSafeEqual(candidate, expectedBuffer);
  });
}

type StripeSession = {
  id?: string;
  client_reference_id?: string | null;
  payment_status?: string;
  amount_total?: number | null;
  currency?: string | null;
  payment_intent?: string | null;
};

type StripeEvent = {
  id?: string;
  type?: string;
  data?: { object?: StripeSession };
};

export async function POST(request: NextRequest) {
  const secret = await getSecret("STRIPE_WEBHOOK_SECRET");
  if (!secret) {
    return NextResponse.json({ error: "STRIPE_WEBHOOK_SECRET non configuré" }, { status: 503 });
  }
  const payload = await request.text();
  const signatureHeader = request.headers.get("stripe-signature") ?? "";
  if (!verifyStripeSignature(payload, signatureHeader, secret)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(payload) as StripeEvent;
  } catch {
    return NextResponse.json({ error: "Événement JSON invalide" }, { status: 400 });
  }
  const session = event.data?.object;
  const reference = session?.client_reference_id;
  if (!event.id || !reference || !session?.id) {
    return NextResponse.json({ error: "Événement Stripe incomplet" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const amount = session.amount_total;
    const currency = session.currency;
    if (
      session.payment_status !== "paid" ||
      typeof amount !== "number" ||
      !Number.isSafeInteger(amount) ||
      !currency
    ) {
      return NextResponse.json({ received: true, ignored: true });
    }
    const result = await confirmOrderPayment(reference, {
      provider: "stripe",
      externalEventId: event.id,
      amount,
      currency: currency.toUpperCase(),
      providerSessionId: session.id,
      providerTransactionId: session.payment_intent ?? null,
    });
    if (result.kind === "missing") {
      return NextResponse.json({ error: "Commande temporairement introuvable" }, { status: 503 });
    }
    if (result.kind === "mismatch") {
      console.error("Stripe payment mismatch", { reference, reason: result.reason });
      return NextResponse.json({ error: result.reason }, { status: 400 });
    }
    if (result.kind === "paid" && result.shouldSendEmail) {
      await sendOrderPaidEmail(result.order);
    } else if (result.kind === "duplicate" && result.order?.status === "paid") {
      await sendOrderPaidEmail(result.order);
    }
  } else if (event.type === "checkout.session.expired") {
    await cancelPendingOrder(reference);
  }

  return NextResponse.json({ received: true });
}
