// Couche paiement côté serveur — utilisée uniquement par /api/checkout.
//
// Trois fournisseurs derrière une même interface :
//  - Stripe (CB, Apple Pay, Google Pay) pour Europe / US ;
//  - CinetPay (Orange Money, MTN MoMo, Wave) pour l'Afrique francophone ;
//  - un mode démo qui simule la session quand les clés API ne sont pas
//    configurées (voir .env.example), pour développer le flux de bout en bout.
//
// En production, la confirmation ferme de la commande doit venir du webhook
// du fournisseur (checkout.session.completed chez Stripe, notify_url chez
// CinetPay), pas du retour navigateur.

import type { Product } from "./products";

export type PaymentMethod = "card" | "momo" | "paypal";

export interface CheckoutLine {
  product: Product;
  qty: number;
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
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PD-${stamp}-${rand}`;
}

export async function createCheckoutSession(input: CheckoutInput): Promise<CheckoutSession> {
  const reference = newReference();

  if (input.method === "card" && process.env.STRIPE_SECRET_KEY) {
    return stripeSession(input, reference);
  }
  if (input.method === "momo" && process.env.CINETPAY_API_KEY && process.env.CINETPAY_SITE_ID) {
    return cinetpaySession(input, reference);
  }

  // Mode démo : aucun prestataire configuré pour ce moyen de paiement.
  return {
    reference,
    url: `${input.origin}/commande/confirmation?ref=${encodeURIComponent(reference)}&demo=1`,
    demo: true,
  };
}

// --- Stripe Checkout (https://docs.stripe.com/api/checkout/sessions/create) ---

async function stripeSession(input: CheckoutInput, reference: string): Promise<CheckoutSession> {
  const params = new URLSearchParams({
    mode: "payment",
    client_reference_id: reference,
    customer_email: input.customer.email,
    success_url: `${input.origin}/commande/confirmation?ref=${encodeURIComponent(reference)}`,
    cancel_url: `${input.origin}/commande`,
  });
  input.lines.forEach(({ product, qty }, i) => {
    params.set(`line_items[${i}][quantity]`, String(qty));
    params.set(`line_items[${i}][price_data][currency]`, "eur");
    params.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(product.priceEur * 100)));
    params.set(`line_items[${i}][price_data][product_data][name]`, product.title);
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });
  if (!res.ok) {
    throw new Error(`Stripe: ${res.status} ${await res.text()}`);
  }
  const session = (await res.json()) as { url: string };
  return { reference, url: session.url, demo: false };
}

// --- CinetPay (https://docs.cinetpay.com) ---

async function cinetpaySession(input: CheckoutInput, reference: string): Promise<CheckoutSession> {
  // CinetPay encaisse en XOF/XAF : conversion EUR → XOF à taux fixe ici,
  // à remplacer par la devise du marché une fois le multi-devises en place.
  const XOF_PER_EUR = 655.957;
  const amountXof = Math.ceil((input.totalEur * XOF_PER_EUR) / 5) * 5; // multiple de 5 exigé

  const res = await fetch("https://api-checkout.cinetpay.com/v2/payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apikey: process.env.CINETPAY_API_KEY,
      site_id: process.env.CINETPAY_SITE_ID,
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
      notify_url: `${input.origin}/api/checkout/webhook/cinetpay`,
      channels: "MOBILE_MONEY",
    }),
  });
  if (!res.ok) {
    throw new Error(`CinetPay: ${res.status} ${await res.text()}`);
  }
  const payload = (await res.json()) as { data?: { payment_url?: string } };
  if (!payload.data?.payment_url) {
    throw new Error("CinetPay: payment_url absent de la réponse");
  }
  return { reference, url: payload.data.payment_url, demo: false };
}
