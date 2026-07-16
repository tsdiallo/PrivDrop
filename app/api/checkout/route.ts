import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProductsByIds } from "@/lib/catalog";
import {
  CouponError,
  attachCheckoutSession,
  cancelPendingOrder,
  confirmOrderPayment,
  createPendingOrder,
  newOrderReference,
} from "@/lib/orders-server";
import { sendOrderPaidEmail } from "@/lib/emails";
import { getSessionUser } from "@/lib/users-server";
import { createCheckoutSession, type CheckoutCustomer } from "@/lib/payments";
import { effectivePrice } from "@/lib/products";
import { eurToCents } from "@/lib/money";
import { getShopConfig, shippingForConfig } from "@/lib/shop-config";

const checkoutSchema = z
  .object({
    lines: z
      .array(
        z
          .object({
            productId: z.string().trim().min(1),
            variantId: z.string().trim().min(1).nullable().optional(),
            qty: z.number().int().min(1).max(99),
          })
          .strict(),
      )
      .min(1, "Panier vide")
      .max(100, "Panier trop volumineux"),
    method: z.enum(["card", "momo"]),
    customer: z
      .object({
        email: z.string().trim().email("Adresse e-mail invalide").max(254),
        name: z.string().trim().min(2, "Nom incomplet").max(120),
        address: z.string().trim().min(5, "Adresse incomplète").max(300),
        city: z.string().trim().min(2, "Ville incomplète").max(120),
        country: z.string().trim().min(2, "Pays incomplet").max(120),
        phone: z.string().trim().max(40),
      })
      .strict(),
    couponCode: z.string().trim().max(64).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.method === "momo" && value.customer.phone.length < 5) {
      ctx.addIssue({
        code: "custom",
        path: ["customer", "phone"],
        message: "Numéro de téléphone requis pour le mobile money",
      });
    }
  });

export async function POST(request: NextRequest) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données de commande invalides" },
      { status: 400 },
    );
  }
  const payload = parsed.data;

  const normalized = new Map<
    string,
    { productId: string; variantId: string | null; qty: number }
  >();
  for (const line of payload.lines) {
    const variantId = line.variantId ?? null;
    const key = `${line.productId}:${variantId ?? ""}`;
    const previous = normalized.get(key);
    const qty = (previous?.qty ?? 0) + line.qty;
    if (qty > 99) {
      return NextResponse.json(
        { error: `Quantité maximale dépassée : ${line.productId}` },
        { status: 400 },
      );
    }
    normalized.set(key, { productId: line.productId, variantId, qty });
  }
  const requestedLines = [...normalized.values()];
  const products = await getProductsByIds(requestedLines.map((line) => line.productId));
  const byId = new Map(products.map((product) => [product.id, product]));

  const lines: Array<{
    productId: string;
    variantId: string | null;
    title: string;
    variantTitle: string | null;
    qty: number;
    priceCents: number;
  }> = [];
  for (const requested of requestedLines) {
    const product = byId.get(requested.productId);
    if (!product) {
      return NextResponse.json(
        { error: `Produit indisponible : ${requested.productId}` },
        { status: 400 },
      );
    }
    const variant = requested.variantId
      ? product.variants.find((candidate) => candidate.id === requested.variantId)
      : undefined;
    if (requested.variantId && !variant) {
      return NextResponse.json(
        { error: `Variante invalide : ${requested.variantId}` },
        { status: 400 },
      );
    }
    if (product.variants.length > 0 && !variant) {
      return NextResponse.json(
        { error: `Choisis une option pour : ${product.title}` },
        { status: 400 },
      );
    }
    if ((variant?.availability ?? product.availability) === "soldout") {
      return NextResponse.json({ error: `Produit épuisé : ${product.title}` }, { status: 409 });
    }
    const priceEur = effectivePrice(product, requested.variantId);
    if (!Number.isFinite(priceEur) || priceEur < 0) {
      return NextResponse.json({ error: "Prix produit invalide" }, { status: 500 });
    }
    lines.push({
      productId: product.id,
      variantId: requested.variantId,
      title: product.title,
      variantTitle: variant?.title ?? null,
      qty: requested.qty,
      priceCents: eurToCents(priceEur),
    });
  }

  const subtotalCents = lines.reduce((sum, line) => sum + line.qty * line.priceCents, 0);
  const config = await getShopConfig();
  const shippingCents = eurToCents(shippingForConfig(subtotalCents / 100, config));
  const customer: CheckoutCustomer = payload.customer;
  const sessionUser = await getSessionUser(request);
  const reference = newOrderReference();

  let order;
  try {
    order = await createPendingOrder({
      reference,
      userId: sessionUser?.id ?? null,
      method: payload.method,
      customer,
      lines,
      subtotalCents,
      shippingCents,
      couponCodeRaw: payload.couponCode || null,
    });
  } catch (error) {
    if (error instanceof CouponError) {
      return NextResponse.json({ error: `Code promo : ${error.message}` }, { status: 400 });
    }
    console.error("checkout order:", error);
    return NextResponse.json({ error: "Impossible de créer la commande" }, { status: 500 });
  }

  try {
    const totalCents = eurToCents(order.totalEur);
    const providerLines =
      order.discountEur > 0
        ? [
            {
              title: `Commande PrivDrop (remise ${order.couponCode})`,
              qty: 1,
              unitPriceCents: totalCents,
            },
          ]
        : [
            ...lines.map((line) => ({
              title: line.variantTitle ? `${line.title} — ${line.variantTitle}` : line.title,
              qty: line.qty,
              unitPriceCents: line.priceCents,
            })),
            ...(shippingCents > 0
              ? [{ title: "Livraison", qty: 1, unitPriceCents: shippingCents }]
              : []),
          ];
    const session = await createCheckoutSession({
      reference,
      lines: providerLines,
      totalCents,
      method: payload.method,
      customer,
      origin: request.nextUrl.origin,
    });
    await attachCheckoutSession(reference, session);

    if (session.demo) {
      const result = await confirmOrderPayment(reference, {
        provider: "demo",
        externalEventId: `demo:${reference}`,
        amount: session.amount,
        currency: session.currency,
        providerSessionId: session.providerSessionId,
        providerTransactionId: session.providerTransactionId,
      });
      if (result.kind === "paid" && result.shouldSendEmail) {
        await sendOrderPaidEmail(result.order);
      }
    }

    return NextResponse.json({
      reference,
      url: session.url,
      demo: session.demo,
      subtotalEur: order.subtotalEur,
      shippingEur: order.shippingEur,
      discountEur: order.discountEur,
      totalEur: order.totalEur,
    });
  } catch (error) {
    await cancelPendingOrder(reference).catch(() => undefined);
    console.error("checkout provider:", error);
    return NextResponse.json(
      { error: "Le prestataire de paiement n'a pas répondu, réessaie dans un instant." },
      { status: 502 },
    );
  }
}
