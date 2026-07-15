import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { cancelPendingOrder, markOrderPaid } from "@/lib/orders-server";
import { sendOrderPaidEmail } from "@/lib/emails";
import { getSecret } from "@/lib/settings";

// Webhook Stripe : source de vérité de l'encaissement CB / wallets.
// Configurer l'endpoint dans dashboard.stripe.com → Webhooks avec
// checkout.session.completed et checkout.session.expired.

const SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

function verifySignature(payload: string, header: string, secret: string): boolean {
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

export async function POST(request: NextRequest) {
  const secret = await getSecret("STRIPE_WEBHOOK_SECRET");
  if (!secret) {
    return NextResponse.json(
      { error: "STRIPE_WEBHOOK_SECRET non configuré (Back office → Intégrations API)" },
      { status: 503 },
    );
  }

  const payload = await request.text();
  const signatureHeader = request.headers.get("stripe-signature") ?? "";
  if (!verifySignature(payload, signatureHeader, secret)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  let event: {
    type?: string;
    data?: { object?: { client_reference_id?: string | null } };
  };
  try {
    event = JSON.parse(payload) as typeof event;
  } catch {
    return NextResponse.json({ error: "Événement JSON invalide" }, { status: 400 });
  }

  const reference = event.data?.object?.client_reference_id;
  if (!reference) return NextResponse.json({ received: true });

  if (event.type === "checkout.session.completed") {
    const paid = await markOrderPaid(reference);
    if (paid) void sendOrderPaidEmail(paid).catch(() => undefined);
  } else if (event.type === "checkout.session.expired") {
    await cancelPendingOrder(reference);
  }

  return NextResponse.json({ received: true });
}
