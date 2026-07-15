// Couche paiement côté serveur — utilisée uniquement par /api/checkout.
//
// Trois fournisseurs derrière une même interface :
//  - Stripe (CB, Apple Pay, Google Pay) pour Europe / US ;
//  - CinetPay (Orange Money, MTN MoMo, Wave) pour l'Afrique francophone ;
//  - un mode démo réservé au développement, sauf activation explicite.
//
// En production, la confirmation ferme de la commande doit venir du webhook
// du fournisseur (checkout.session.completed chez Stripe, notify_url chez
// CinetPay), pas du retour navigateur.

import { randomBytes } from "crypto";
import { getSecret } from "./settings";

export type PaymentMethod = "card" | "momo" | "paypal";

export interface CheckoutLine {
  /** Libellé affiché chez le prestataire (titre + variante). */
  title: string;
  qty: number;
  unitPriceEur: number;
}

export interface CheckoutCustomer {
  email: string;
  name: string;
  address: string;
  city: string;
  country: string;
  phone: string;
}

export interface CheckoutInput {
  lines: CheckoutLine[];
  totalEur: number;
  method: PaymentMethod;
  customer: CheckoutCustomer;
  /** Origine (https://…) utilisée pour construire les URLs de retour. */
  origin: string;
}

export interface CheckoutSession {
  reference: string;
  /** URL vers laquelle rediriger le client pour payer (ou confirmer en démo). */
  url: string;
  demo: boolean;
}

function newReference(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const entropy = randomBytes(6).toString("hex").toUpperCase();
  return `PD-${stamp}-${entropy}`;
}

function demoPaymentsAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_PAYMENTS === "true";
}

function demoSession(input: CheckoutInput, reference: string): CheckoutSession {
  return {
    reference,
    url: `${input.origin}/commande/confirmation?ref=${encodeURIComponent(reference)}&demo=1`,
    demo: true,
  };
}

function missingProvider(input: CheckoutInput, reference: string, provider: string): CheckoutSession {
  if (demoPaymentsAllowed()) return demoSession(input, reference);
  throw new Error(`${provider} n'est pas configuré en production`);
}

export async function createCheckoutSession(input: CheckoutInput): Promise<CheckoutSession> {
  const reference = newReference();

  // Une commande intégralement remisée ne doit pas être envoyée à un
  // prestataire qui refuserait un montant nul. Ce cas est payé sans fournisseur.
  if (input.totalEur <= 0) return demoSession(input, reference);

  // Clés lues dans le magasin de réglages (back office → Intégrations API),
  // avec repli sur les variables d'environnement.
  if (input.method === "card") {
    const stripeKey = await getSecret("STRIPE_SECRET_KEY");
    return stripeKey
      ? stripeSession(input, reference, stripeKey)
      : missingProvider(input, reference, "Stripe");
  }

  if (input.method === "momo") {
    const [apiKey, siteId] = await Promise.all([
      getSecret("CINETPAY_API_KEY"),
      getSecret("CINETPAY_SITE_ID"),
    ]);
    return apiKey && siteId
      ? cinetpaySession(input, reference, apiKey, siteId)
      : missingProvider(input, reference, "CinetPay");
  }

  // Le bouton PayPal reste visible dans l'interface historique, mais aucun
  // connecteur n'existe encore : jamais de commande gratuite silencieuse en prod.
  return missingProvider(input, reference, "PayPal");
}

// --- Stripe Checkout (https://docs.stripe.com/api/checkout/sessions/create) ---

async function stripeSession(
  input: CheckoutInput,
  reference: string,
  secretKey: string,
): Promise<CheckoutSession> {
  const params = new URLSearchParams({
    mode: "payment",
    client_reference_id: reference,
    customer_email: input.customer.email,
    success_url: `${input.origin}/commande/confirmation?ref=${encodeURIComponent(reference)}`,
    cancel_url: `${input.origin}/commande`,
  });
  input.lines.forEach(({ title, qty, unitPriceEur }, index) => {
    params.set(`line_items[${index}][quantity]`, String(qty));
    params.set(`line_items[${index}][price_data][currency]`, "eur");
    params.set(
      `line_items[${index}][price_data][unit_amount]`,
      String(Math.round(unitPriceEur * 100)),
    );
    params.set(`line_items[${index}][price_data][product_data][name]`, title);
  });

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Stripe: ${response.status} ${await response.text()}`);
  }
  const session = (await response.json()) as { url?: string | null };
  if (!session.url) throw new Error("Stripe: URL de paiement absente de la réponse");
  return { reference, url: session.url, demo: false };
}

// --- CinetPay (https://docs.cinetpay.com) ---

async function cinetpaySession(
  input: CheckoutInput,
  reference: string,
  apiKey: string,
  siteId: string,
): Promise<CheckoutSession> {
  // CinetPay encaisse en XOF/XAF : conversion EUR → XOF à taux fixe ici,
  // à remplacer par la devise du marché une fois le multi-devises en place.
  const XOF_PER_EUR = 655.957;
  const amountXof = Math.max(5, Math.ceil((input.totalEur * XOF_PER_EUR) / 5) * 5);

  const response = await fetch("https://api-checkout.cinetpay.com/v2/payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apikey: apiKey,
      site_id: siteId,
      transaction_id: reference,
      amount: amountXof,
      currency: "XOF",
      description: `Commande PrivDrop ${reference}`,
      customer_name: input.customer.name,
      customer_email: input.customer.email,
      customer_phone_number: input.customer.phone,
      customer_address: input.customer.address,
      customer_city: input.customer.city,
      customer_country: input.customer.country,
      return_url: `${input.origin}/commande/confirmation?ref=${encodeURIComponent(reference)}`,
      notify_url: `${input.origin}/api/webhooks/cinetpay`,
      channels: "MOBILE_MONEY",
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`CinetPay: ${response.status} ${await response.text()}`);
  }
  const payload = (await response.json()) as { data?: { payment_url?: string } };
  if (!payload.data?.payment_url) {
    throw new Error("CinetPay: payment_url absent de la réponse");
  }
  return { reference, url: payload.data.payment_url, demo: false };
}
