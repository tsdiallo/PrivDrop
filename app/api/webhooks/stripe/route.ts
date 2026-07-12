import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOrderByReference, updateOrder } from "@/lib/orders-server";
import { sendOrderPaidEmail } from "@/lib/emails";
import { getSecret } from "@/lib/settings";

// Webhook Stripe : source de vérité de l'encaissement CB / wallets.
// Configurer l'endpoint dans dashboard.stripe.com → Webhooks avec
// l'événement checkout.session.completed, puis coller le secret whsec_…
// dans Back office → Intégrations API.

function verifySignature(payload: string, header: string, secret: string): boolean {
  const parts = new Map(
    header.split(",").map((p) => p.split("=", 2) as [string, string]),
  );
  const timestamp = parts.get("t");
  const signature = parts.get("v1");
  if (!timestamp || !signature) return false;

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signature, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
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

  const event = JSON.parse(payload) as {
    type: string;
    data: { object: { client_reference_id?: string | null } };
  };

  // Un webhook (relivrable, potentiellement en retard) ne touche qu'aux
  // commandes encore en attente : jamais de rétrogradation d'une commande
  // déjà expédiée ou livrée.
  const reference = event.data.object.client_reference_id;
  const order = reference ? await getOrderByReference(reference) : undefined;
  if (order?.status === "pending") {
    if (event.type === "checkout.session.completed") {
      const paid = await updateOrder(order.reference, { status: "paid" });
      if (paid) void sendOrderPaidEmail(paid).catch(() => undefined);
    } else if (event.type === "checkout.session.expired") {
      await updateOrder(order.reference, { status: "cancelled" });
    }
  }

  return NextResponse.json({ received: true });
}
