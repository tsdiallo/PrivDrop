// Templates d'e-mails transactionnels. Appelés en « fire and forget » :
// jamais bloquants pour le flux de commande.

import { sendEmail } from "./mailer";
import type { ServerOrder } from "./orders-server";

const wrap = (title: string, body: string) => `
<div style="background:#0a0a0a;color:#f5f1e8;font-family:Arial,sans-serif;padding:32px">
  <div style="max-width:560px;margin:0 auto">
    <p style="font-size:22px;letter-spacing:3px;margin:0 0 24px">
      PRIV<span style="color:#c8102e">DROP</span>
    </p>
    <h1 style="font-size:24px;margin:0 0 16px">${title}</h1>
    ${body}
    <p style="color:#c9c2b4;font-size:12px;margin-top:32px">
      PrivDrop — livraison suivie, retours 30 jours, paiement sécurisé.
    </p>
  </div>
</div>`;

const linesHtml = (order: ServerOrder) =>
  order.lines
    .map(
      (l) =>
        `<tr>
          <td style="padding:6px 0;color:#f5f1e8">${l.title}${l.variantTitle ? ` — ${l.variantTitle}` : ""} × ${l.qty}</td>
          <td style="padding:6px 0;text-align:right;color:#d4af37">${(l.priceEur * l.qty).toFixed(2)} €</td>
        </tr>`,
    )
    .join("");

export async function sendOrderPaidEmail(order: ServerOrder): Promise<void> {
  await sendEmail({
    to: order.customer.email,
    subject: `Commande ${order.reference} confirmée — PrivDrop`,
    html: wrap(
      "Merci, ta commande est confirmée ⚔️",
      `<p style="color:#c9c2b4">Référence : <strong style="color:#f5f1e8">${order.reference}</strong></p>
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
  const trackUrl = order.tracking
    ? `https://t.17track.net/fr#nums=${encodeURIComponent(order.tracking)}`
    : null;
  await sendEmail({
    to: order.customer.email,
    subject: `Commande ${order.reference} expédiée — PrivDrop`,
    html: wrap(
      "Ta commande est en route 🏯",
      `<p style="color:#c9c2b4">Référence : <strong style="color:#f5f1e8">${order.reference}</strong></p>
       ${
         order.tracking
           ? `<p>Numéro de suivi : <strong>${order.tracking}</strong></p>
              <p><a href="${trackUrl}" style="color:#d4af37">Suivre mon colis →</a></p>`
           : ""
       }
       <p style="color:#c9c2b4">Délai indicatif : 10 à 20 jours selon la destination. Le suivi est aussi visible dans ton espace client.</p>`,
    ),
  });
}
