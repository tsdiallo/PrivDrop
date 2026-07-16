import type { EmailEventType } from "@prisma/client";
import { db } from "./db";
import { escapeHtml } from "./html";
import { sendEmail } from "./mailer";
import type { ServerOrder } from "./orders-server";

const PROCESSING_LEASE_MS = 5 * 60_000;

const wrap = (title: string, body: string) => `
<div style="background:#0a0a0a;color:#f5f1e8;font-family:Arial,sans-serif;padding:32px">
  <div style="max-width:560px;margin:0 auto">
    <p style="font-size:22px;letter-spacing:3px;margin:0 0 24px">
      PRIV<span style="color:#c8102e">DROP</span>
    </p>
    <h1 style="font-size:24px;margin:0 0 16px">${escapeHtml(title)}</h1>
    ${body}
    <p style="color:#c9c2b4;font-size:12px;margin-top:32px">
      PrivDrop — livraison suivie, retours 30 jours, paiement sécurisé.
    </p>
  </div>
</div>`;

const linesHtml = (order: ServerOrder) =>
  order.lines
    .map((line) => {
      const title = escapeHtml(line.title);
      const variant = line.variantTitle ? ` — ${escapeHtml(line.variantTitle)}` : "";
      return `<tr>
        <td style="padding:6px 0;color:#f5f1e8">${title}${variant} × ${line.qty}</td>
        <td style="padding:6px 0;text-align:right;color:#d4af37">${(
          line.priceEur * line.qty
        ).toFixed(2)} €</td>
      </tr>`;
    })
    .join("");

async function claimEmail(order: ServerOrder, type: EmailEventType): Promise<string | null> {
  const orderRow = await db.order.findUnique({
    where: { reference: order.reference },
    select: { id: true },
  });
  if (!orderRow) return null;

  const event = await db.emailEvent.upsert({
    where: { orderId_type: { orderId: orderRow.id, type } },
    create: { orderId: orderRow.id, type },
    update: {},
  });
  if (event.status === "sent") return null;

  const leaseExpiredAt = new Date(Date.now() - PROCESSING_LEASE_MS);
  const claim = await db.emailEvent.updateMany({
    where: {
      id: event.id,
      OR: [
        { status: { in: ["pending", "failed"] } },
        { status: "processing", updatedAt: { lt: leaseExpiredAt } },
      ],
    },
    data: {
      status: "processing",
      attempts: { increment: 1 },
      lastError: null,
    },
  });
  return claim.count === 1 ? event.id : null;
}

async function deliverEmail(input: {
  order: ServerOrder;
  type: EmailEventType;
  subject: string;
  html: string;
}): Promise<void> {
  const eventId = await claimEmail(input.order, input.type);
  if (!eventId) return;

  const result = await sendEmail({
    to: input.order.customer.email,
    subject: input.subject,
    html: input.html,
  });
  await db.emailEvent.update({
    where: { id: eventId },
    data: result.sent
      ? { status: "sent", sentAt: new Date(), lastError: null }
      : { status: "failed", lastError: result.reason?.slice(0, 1000) ?? "Envoi refusé" },
  });
  if (!result.sent) {
    console.error("email outbox:", result.reason ?? "Envoi refusé", {
      reference: input.order.reference,
      type: input.type,
    });
  }
}

export async function sendOrderPaidEmail(order: ServerOrder): Promise<void> {
  const reference = escapeHtml(order.reference);
  await deliverEmail({
    order,
    type: "order_paid",
    subject: `Commande ${order.reference} confirmée — PrivDrop`,
    html: wrap(
      "Merci, ta commande est confirmée ⚔️",
      `<p style="color:#c9c2b4">Référence : <strong style="color:#f5f1e8">${reference}</strong></p>
       <table style="width:100%;border-collapse:collapse;margin:16px 0">${linesHtml(order)}
         <tr><td style="padding:10px 0;border-top:1px solid #262229">Livraison</td>
             <td style="padding:10px 0;border-top:1px solid #262229;text-align:right;color:#d4af37">
               ${order.shippingEur === 0 ? "Offerte" : `${order.shippingEur.toFixed(2)} €`}</td></tr>
         <tr><td style="padding:6px 0;font-weight:bold">Total</td>
             <td style="padding:6px 0;text-align:right;font-weight:bold;color:#d4af37">${order.totalEur.toFixed(2)} €</td></tr>
       </table>
       <p style="color:#c9c2b4">Ta commande part en préparation sous 24 h ouvrées — tu recevras le numéro de suivi dès l'expédition.</p>`,
    ),
  });
}

export async function sendOrderShippedEmail(order: ServerOrder): Promise<void> {
  const reference = escapeHtml(order.reference);
  const tracking = order.tracking ? escapeHtml(order.tracking) : null;
  const trackUrl = order.tracking
    ? `https://t.17track.net/fr#nums=${encodeURIComponent(order.tracking)}`
    : null;
  await deliverEmail({
    order,
    type: "order_shipped",
    subject: `Commande ${order.reference} expédiée — PrivDrop`,
    html: wrap(
      "Ta commande est en route 🏯",
      `<p style="color:#c9c2b4">Référence : <strong style="color:#f5f1e8">${reference}</strong></p>
       ${
         tracking && trackUrl
           ? `<p>Numéro de suivi : <strong>${tracking}</strong></p>
              <p><a href="${escapeHtml(trackUrl)}" style="color:#d4af37">Suivre mon colis →</a></p>`
           : ""
       }
       <p style="color:#c9c2b4">Délai indicatif : 10 à 20 jours selon la destination. Le suivi est aussi visible dans ton espace client.</p>`,
    ),
  });
}
