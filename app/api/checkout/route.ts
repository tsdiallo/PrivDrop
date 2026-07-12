import { NextRequest, NextResponse } from "next/server";
import { getProductsByIds } from "@/lib/catalog";
import { createOrder } from "@/lib/orders-server";
import { sendOrderPaidEmail } from "@/lib/emails";
import { getSessionUser } from "@/lib/users-server";
import { createCheckoutSession, type CheckoutCustomer, type PaymentMethod } from "@/lib/payments";
import { effectivePrice } from "@/lib/products";
import { shippingFor } from "@/lib/shipping";

// Création d'une session de paiement. Les prix sont TOUJOURS relus côté
// serveur depuis le catalogue — le client n'envoie que des identifiants
// produit/variante et des quantités.

interface Payload {
  lines: { productId: string; variantId?: string | null; qty: number }[];
  method: PaymentMethod;
  customer: CheckoutCustomer;
}

const METHODS: PaymentMethod[] = ["card", "momo", "paypal"];

export async function POST(request: NextRequest) {
  let payload: Payload;
  try {
    payload = (await request.json()) as Payload;
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400 });
  }

  if (!Array.isArray(payload.lines) || payload.lines.length === 0) {
    return NextResponse.json({ error: "Panier vide" }, { status: 400 });
  }
  if (!METHODS.includes(payload.method)) {
    return NextResponse.json({ error: "Moyen de paiement inconnu" }, { status: 400 });
  }
  const customer = payload.customer;
  if (
    !customer?.email ||
    !customer.name ||
    !customer.address ||
    !customer.city ||
    !customer.country
  ) {
    return NextResponse.json({ error: "Coordonnées de livraison incomplètes" }, { status: 400 });
  }

  const products = await getProductsByIds(payload.lines.map((l) => l.productId));
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines = [];
  for (const l of payload.lines) {
    const product = byId.get(l.productId);
    const qty = Number.isInteger(l.qty) ? l.qty : 0;
    if (!product || qty < 1 || qty > 99) {
      return NextResponse.json({ error: `Ligne invalide : ${l.productId}` }, { status: 400 });
    }
    const variantId = l.variantId ?? null;
    const variant = variantId ? product.variants.find((v) => v.id === variantId) : undefined;
    if (variantId && !variant) {
      return NextResponse.json({ error: `Variante invalide : ${variantId}` }, { status: 400 });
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
    lines.push({
      productId: product.id,
      variantId,
      title: product.title,
      variantTitle: variant?.title ?? null,
      qty,
      priceEur: effectivePrice(product, variantId),
      product,
    });
  }

  const subtotalEur = lines.reduce((sum, l) => sum + l.qty * l.priceEur, 0);
  const shippingEur = shippingFor(subtotalEur);

  try {
    const session = await createCheckoutSession({
      lines: lines.map((l) => ({
        title: l.variantTitle ? `${l.title} — ${l.variantTitle}` : l.title,
        qty: l.qty,
        unitPriceEur: l.priceEur,
      })),
      totalEur: subtotalEur + shippingEur,
      method: payload.method,
      customer,
      origin: request.nextUrl.origin,
    });

    // Commande enregistrée côté serveur : en mode démo elle passe payée
    // directement ; sinon elle reste en attente jusqu'à la confirmation du
    // webhook du prestataire (jamais du retour navigateur). Rattachée au
    // compte client si une session est ouverte.
    const sessionUser = await getSessionUser(request);
    const order = await createOrder({
      reference: session.reference,
      status: session.demo ? "paid" : "pending",
      demo: session.demo,
      userId: sessionUser?.id ?? null,
      method: payload.method,
      customer,
      lines: lines.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        title: l.title,
        variantTitle: l.variantTitle,
        qty: l.qty,
        priceEur: l.priceEur,
      })),
      subtotalEur,
      shippingEur,
      totalEur: subtotalEur + shippingEur,
    });
    if (order.status === "paid") {
      void sendOrderPaidEmail(order).catch(() => undefined);
    }

    return NextResponse.json({
      reference: session.reference,
      url: session.url,
      demo: session.demo,
      subtotalEur,
      shippingEur,
      totalEur: subtotalEur + shippingEur,
    });
  } catch (err) {
    console.error("checkout:", err);
    return NextResponse.json(
      { error: "Le prestataire de paiement n'a pas répondu, réessaie dans un instant." },
      { status: 502 },
    );
  }
}
