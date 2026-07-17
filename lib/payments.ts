// Adaptateurs de paiement. La commande et son Payment existent en base avant
// tout appel réseau ; ce module ne génère donc jamais de référence métier.

import { getSecret } from "./settings";
import { xofFromEurCents } from "./money";

export type PaymentMethod = "card" | "momo";
export type PaymentProvider = "stripe" | "cinetpay" | "demo";

export interface CheckoutLine {
  title: string;
  qty: number;
  unitPriceCents: number;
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
  reference: string;
  lines: CheckoutLine[];
  totalCents: number;
  method: PaymentMethod;
  customer: CheckoutCustomer;
  origin: string;
}

export interface CheckoutSession {
  reference: string;
  provider: PaymentProvider;
  providerSessionId: string | null;
  providerTransactionId: string | null;
  url: string;
  demo: boolean;
  amount: number;
  currency: "EUR" | "XOF";
}

function demoPaymentsAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_PAYMENTS === "true";
}

function demoSession(input: CheckoutInput): CheckoutSession {
  return {
    reference: input.reference,
    provider: "demo",
    providerSessionId: `demo_${input.reference}`,
    providerTransactionId: input.reference,
    url: `${input.origin}/commande/confirmation?ref=${encodeURIComponent(input.reference)}&demo=1`,
    demo: true,
    amount: input.totalCents,
    currency: "EUR",
  };
}

function missingProvider(input: CheckoutInput, provider: string): CheckoutSession {
  if (demoPaymentsAllowed()) return demoSession(input);
  throw new Error(`${provider} n'est pas configuré en production`);
}

export async function createCheckoutSession(input: CheckoutInput): Promise<CheckoutSession> {
  if (input.totalCents < 0 || !Number.isSafeInteger(input.totalCents)) {
    throw new TypeError("Montant de commande invalide");
  }
  if (input.totalCents === 0) return demoSession(input);

  if (input.method === "card") {
    const stripeKey = await getSecret("STRIPE_SECRET_KEY");
    return stripeKey
      ? stripeSession(input, stripeKey)
      : missingProvider(input, "Stripe");
  }

  const [apiKey, siteId] = await Promise.all([
    getSecret("CINETPAY_API_KEY"),
    getSecret("CINETPAY_SITE_ID"),
  ]);
  return apiKey && siteId
    ? cinetpaySession(input, apiKey, siteId)
    : missingProvider(input, "CinetPay");
}

async function stripeSession(input: CheckoutInput, secretKey: string): Promise<CheckoutSession> {
  const params = new URLSearchParams({
    mode: "payment",
    client_reference_id: input.reference,
    customer_email: input.customer.email,
    success_url: `${input.origin}/commande/confirmation?ref=${encodeURIComponent(input.reference)}`,
    cancel_url: `${input.origin}/commande`,
  });
  input.lines.forEach(({ title, qty, unitPriceCents }, index) => {
    params.set(`line_items[${index}][quantity]`, String(qty));
    params.set(`line_items[${index}][price_data][currency]`, "eur");
    params.set(`line_items[${index}][price_data][unit_amount]`, String(unitPriceCents));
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
  const session = (await response.json()) as {
    id?: string;
    url?: string | null;
    payment_intent?: string | null;
  };
  if (!session.id || !session.url) {
    throw new Error("Stripe: session ou URL de paiement absente de la réponse");
  }
  return {
    reference: input.reference,
    provider: "stripe",
    providerSessionId: session.id,
    providerTransactionId: session.payment_intent ?? null,
    url: session.url,
    demo: false,
    amount: input.totalCents,
    currency: "EUR",
  };
}

async function cinetpaySession(
  input: CheckoutInput,
  apiKey: string,
  siteId: string,
): Promise<CheckoutSession> {
  const amountXof = xofFromEurCents(input.totalCents);
  const response = await fetch("https://api-checkout.cinetpay.com/v2/payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apikey: apiKey,
      site_id: siteId,
      transaction_id: input.reference,
      amount: amountXof,
      currency: "XOF",
      description: `Commande PrivDrop ${input.reference}`,
      customer_name: input.customer.name,
      customer_email: input.customer.email,
      customer_phone_number: input.customer.phone,
      customer_address: input.customer.address,
      customer_city: input.customer.city,
      customer_country: input.customer.country,
      return_url: `${input.origin}/commande/confirmation?ref=${encodeURIComponent(input.reference)}`,
      notify_url: `${input.origin}/api/webhooks/cinetpay`,
      channels: "MOBILE_MONEY",
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`CinetPay: ${response.status} ${await response.text()}`);
  }
  const payload = (await response.json()) as {
    data?: { payment_url?: string; payment_token?: string };
  };
  if (!payload.data?.payment_url) {
    throw new Error("CinetPay: payment_url absent de la réponse");
  }
  return {
    reference: input.reference,
    provider: "cinetpay",
    providerSessionId: payload.data.payment_token ?? input.reference,
    providerTransactionId: input.reference,
    url: payload.data.payment_url,
    demo: false,
    amount: amountXof,
    currency: "XOF",
  };
}
