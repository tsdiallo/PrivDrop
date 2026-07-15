import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProductsByIds } from "@/lib/catalog";
import { createOrder } from "@/lib/orders-server";
import { sendOrderPaidEmail } from "@/lib/emails";
import { getSessionUser } from "@/lib/users-server";
import { createCheckoutSession, type CheckoutCustomer } from "@/lib/payments";
import { effectivePrice } from "@/lib/products";
import { checkCoupon, consumeCoupon } from "@/lib/coupons";
import { getShopConfig, shippingForConfig } from "@/lib/shop-config";

// Création d'une session de paiement. Les prix sont TOUJOURS relus côté
// serveur depuis le catalogue — le client n'envoie que des identifiants
// produit/variante et des quantités.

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
    method: z.enum(["card", "momo", "paypal"]),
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

  // Consolide les doublons pour empêcher de contourner la limite de quantité
  // en envoyant plusieurs fois la même ligne.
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

  const lines = [];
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

    const availability = variant?.availability ?? product.availability;
    if (availability === "soldout") {
      return NextResponse.json({ error: `Produit épuisé : ${product.title}` }, { status: 409 });
    }

    const priceEur = effectivePrice(product, requested.variantId);
    if (!Number.isFinite(priceEur) || priceEur < 0) {
      console.error("Prix catalogue invalide", { productId: product.id, priceEur });
      return NextResponse.json({ error: "Prix produit invalide" }, { status: 500 });
    }

    lines.push({
      productId: product.id,
      variantId: requested.variantId,
      title: product.title,
      variantTitle: variant?.title ?? null,
      qty: requested.qty,
      priceEur,
      product,
    });
  }

  const subtotalEur = Math.round(lines.reduce((sum, line) => sum + line.qty * line.priceEur, 0) * 100) / 100;
  const config = await getShopConfig();
  const shippingEur = shippingForConfig(subtotalEur, config);

  // Coupon : revalidé côté serveur, remise plafonnée au sous-total.
  let discountEur = 0;
  let couponCode: string | null = null;
  if (payload.couponCode) {
    const coupon = await checkCoupon(payload.couponCode, subtotalEur);
    if (!coupon.valid) {
      return NextResponse.json({ error: `Code promo : ${coupon.reason}` }, { status: 400 });
    }
    discountEur = coupon.discountEur ?? 0;
    couponCode = coupon.code ?? null;
  }
  const totalEur = Math.max(
    0,
    Math.round((subtotalEur - discountEur + shippingEur) * 100) / 100,
  );

  try {
    const providerLines =
      discountEur > 0
        ? [{ title: `Commande PrivDrop (remise ${couponCode})`, qty: 1, unitPriceEur: totalEur }]
        : [
            ...lines.map((line) => ({
              title: line.variantTitle ? `${line.title} — ${line.variantTitle}` : line.title,
              qty: line.qty,
              unitPriceEur: line.priceEur,
            })),
            ...(shippingEur > 0
              ? [{ title: "Livraison", qty: 1, unitPriceEur: shippingEur }]
              : []),
          ];
    const customer: CheckoutCustomer = payload.customer;
    const session = await createCheckoutSession({
      lines: providerLines,
      totalEur,
      method: payload.method,
      customer,
      origin: request.nextUrl.origin,
    });

    // Commande enregistrée côté serveur : en mode démo ou pour un total nul,
    // elle passe payée directement ; sinon elle attend le webhook du prestataire.
    const sessionUser = await getSessionUser(request);
    const order = await createOrder({
      reference: session.reference,
      status: session.demo ? "paid" : "pending",
      demo: session.demo,
      userId: sessionUser?.id ?? null,
      method: payload.method,
      customer,
      lines: lines.map((line) => ({
        productId: line.productId,
        variantId: line.variantId,
        title: line.title,
        variantTitle: line.variantTitle,
        qty: line.qty,
        priceEur: line.priceEur,
      })),
      subtotalEur,
      shippingEur,
      totalEur,
      couponCode,
      discountEur,
    });

    // Une tentative de paiement abandonnée ne doit pas brûler un coupon limité.
    // Les paiements réels le consomment lors de la transition webhook vers paid.
    if (couponCode && order.status === "paid") await consumeCoupon(couponCode);
    if (order.status === "paid") {
      void sendOrderPaidEmail(order).catch(() => undefined);
    }

    return NextResponse.json({
      reference: session.reference,
      url: session.url,
      demo: session.demo,
      subtotalEur,
      shippingEur,
      discountEur,
      totalEur,
    });
  } catch (err) {
    console.error("checkout:", err);
    return NextResponse.json(
      { error: "Le prestataire de paiement n'a pas répondu, réessaie dans un instant." },
      { status: 502 },
    );
  }
}
