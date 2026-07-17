"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FREE_SHIPPING_THRESHOLD_EUR, SHIPPING_EUR, useCart } from "@/lib/cart";
import type { ShopConfig } from "@/lib/shop-config";
import { saveOrder } from "@/lib/orders";
import type { PaymentMethod } from "@/lib/payments";
import { formatPrice } from "@/lib/products";
import type { PublicUser } from "@/lib/users-server";

// Checkout : coordonnées de livraison + choix du moyen de paiement.
// La session est créée côté serveur (/api/checkout) qui relit les prix du
// catalogue ; sans clés Stripe/CinetPay configurées, le flux tourne en mode
// démo et redirige directement vers la confirmation.

const paymentMethods: { id: PaymentMethod; label: string; via: string }[] = [
  { id: "card", label: "Carte bancaire · Apple Pay · Google Pay", via: "via Stripe" },
  { id: "momo", label: "Orange Money · MTN MoMo · Wave", via: "via CinetPay" },
  { id: "paypal", label: "PayPal", via: "" },
];

const emptyCustomer = {
  email: "",
  name: "",
  address: "",
  city: "",
  country: "",
  phone: "",
};

const fields: { key: keyof typeof emptyCustomer; label: string; type: string; span?: boolean }[] = [
  { key: "name", label: "Nom complet", type: "text" },
  { key: "email", label: "E-mail", type: "email" },
  { key: "address", label: "Adresse", type: "text", span: true },
  { key: "city", label: "Ville", type: "text" },
  { key: "country", label: "Pays", type: "text" },
  { key: "phone", label: "Téléphone (requis pour mobile money)", type: "tel", span: true },
];

export default function CommandePage() {
  const router = useRouter();
  const { lines, subtotalEur, clear } = useCart();
  const [method, setMethod] = useState<PaymentMethod>("card");
  const [customer, setCustomer] = useState(emptyCustomer);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<ShopConfig>({
    shippingEur: SHIPPING_EUR,
    freeShippingThresholdEur: FREE_SHIPPING_THRESHOLD_EUR,
    deliveryEstimate: "10–20 jours ouvrés",
  });
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discountEur: number; label: string } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/shop-config")
      .then(async (res) => {
        if (res.ok) setConfig(((await res.json()) as { config: ShopConfig }).config);
      })
      .catch(() => undefined);
  }, []);

  async function applyCoupon() {
    setCouponError(null);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponInput,
          lines: lines.map((l) => ({
            productId: l.productId,
            variantId: l.variantId,
            qty: l.qty,
          })),
        }),
      });
      const data = (await res.json()) as {
        result?: { valid: boolean; reason?: string; code?: string; discountEur?: number; label?: string };
      };
      if (!data.result?.valid) {
        setCoupon(null);
        setCouponError(data.result?.reason ?? "Code invalide");
        return;
      }
      setCoupon({
        code: data.result.code!,
        discountEur: data.result.discountEur!,
        label: data.result.label!,
      });
    } catch {
      setCouponError("Vérification impossible, réessayez.");
    }
  }

  const shipping = subtotalEur >= config.freeShippingThresholdEur ? 0 : config.shippingEur;
  const discount = Math.min(coupon?.discountEur ?? 0, subtotalEur);
  const total = Math.round((subtotalEur - discount + shipping) * 100) / 100;

  // Client connecté : pré-remplit le formulaire avec l'adresse par défaut du
  // carnet, sans écraser une saisie déjà commencée.
  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (res) => {
        if (!res.ok) return;
        const { user } = (await res.json()) as { user: PublicUser };
        const addr = user.addresses.find((a) => a.isDefault) ?? user.addresses[0];
        setCustomer((prev) => {
          if (Object.values(prev).some((v) => v.trim())) return prev;
          return {
            email: user.email,
            name: addr?.name ?? user.name,
            address: addr?.address ?? "",
            city: addr?.city ?? "",
            country: addr?.country ?? "",
            phone: addr?.phone ?? "",
          };
        });
      })
      .catch(() => undefined);
  }, []);

  async function pay() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: lines.map((l) => ({
            productId: l.productId,
            variantId: l.variantId,
            qty: l.qty,
          })),
          method,
          customer,
          couponCode: coupon?.code,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        reference: string;
        url: string;
        demo: boolean;
        subtotalEur: number;
        shippingEur: number;
        totalEur: number;
      };
      if (!res.ok) {
        setError(data.error ?? "Une erreur est survenue, réessayez.");
        return;
      }

      saveOrder({
        reference: data.reference,
        createdAt: new Date().toISOString(),
        lines: lines.map((l) => ({
          title: l.variant ? `${l.product.title} — ${l.variant.title}` : l.product.title,
          qty: l.qty,
          priceEur: l.unitPriceEur,
          glyph: l.product.art.glyph,
          artFrom: l.product.art.from,
          artTo: l.product.art.to,
        })),
        subtotalEur: data.subtotalEur,
        shippingEur: data.shippingEur,
        totalEur: data.totalEur,
        method,
        customer: {
          name: customer.name,
          email: customer.email,
          city: customer.city,
          country: customer.country,
        },
      });
      clear();
      if (data.demo) {
        router.push(new URL(data.url).pathname + new URL(data.url).search);
      } else {
        window.location.assign(data.url);
      }
    } catch {
      setError("Connexion impossible, vérifiez votre réseau et réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Votre panier est vide</h1>
        <p className="mt-4 text-text-muted">Découvrez le catalogue pour commencer vos achats.</p>
        <Link
          href="/produits"
          className="mt-8 inline-block rounded-lg bg-accent px-8 py-3 font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          Voir le catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Finaliser la commande</h1>
      <form
        className="mt-10 grid gap-10 lg:grid-cols-[1fr_24rem]"
        onSubmit={(e) => {
          e.preventDefault();
          void pay();
        }}
      >
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-text-muted">
            Récapitulatif
          </h2>
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-white">
            {lines.map(({ product, variant, variantId, qty, unitPriceEur }) => (
              <li key={`${product.id}:${variantId ?? ""}`} className="flex items-center gap-4 p-4">
                <div
                  className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle"
                  style={{
                    background: "linear-gradient(145deg, #eeece7, #ffffff)",
                  }}
                >
                  <span aria-hidden className="font-display text-[10px] font-bold uppercase tracking-wider text-text-soft">
                    PrivDrop
                  </span>
                </div>
                <div className="flex-1">
                  <p className="font-medium">{product.title}</p>
                  {variant && <p className="text-xs text-text-muted">{variant.title}</p>}
                  <p className="text-sm text-text-muted">Quantité : {qty}</p>
                </div>
                <span className="font-display font-bold text-accent">
                  {formatPrice(unitPriceEur * qty)}
                </span>
              </li>
            ))}
          </ul>

          <h2 className="mt-10 text-sm font-semibold uppercase tracking-wider text-text-muted">
            Livraison
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {fields.map((field) => (
              <label
                key={field.key}
                className={`block text-sm ${field.span ? "sm:col-span-2" : ""}`}
              >
                <span className="font-medium text-text-muted">{field.label}</span>
                <input
                  type={field.type}
                  required
                  value={customer[field.key]}
                  onChange={(e) =>
                    setCustomer((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-border bg-white px-4 py-2.5 outline-none transition-colors focus:border-accent"
                />
              </label>
            ))}
          </div>

          <h2 className="mt-10 text-sm font-semibold uppercase tracking-wider text-text-muted">
            Moyen de paiement
          </h2>
          <div className="mt-4 space-y-3">
            {paymentMethods.map((pm) => (
              <label
                key={pm.id}
                className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-colors ${
                  method === pm.id
                    ? "border-accent bg-accent-soft"
                    : "border-border bg-white hover:border-border-strong"
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value={pm.id}
                  checked={method === pm.id}
                  onChange={() => setMethod(pm.id)}
                  className="accent-[#285f5a]"
                />
                <span className="flex-1">
                  {pm.label}
                  {pm.via && <span className="ml-2 text-xs text-text-muted">{pm.via}</span>}
                </span>
              </label>
            ))}
          </div>
        </section>

        <aside className="h-fit rounded-xl border border-border bg-white p-6 shadow-sm">
          <div className="mb-4 flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Code promo"
              className="w-full rounded-lg border border-border bg-white px-4 py-2 font-mono text-xs uppercase outline-none transition-colors focus:border-accent"
            />
            <button
              type="button"
              disabled={!couponInput.trim()}
              onClick={() => void applyCoupon()}
              className="shrink-0 rounded-lg border border-accent px-4 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft disabled:border-border disabled:text-text-soft"
            >
              Appliquer
            </button>
          </div>
          {couponError && <p className="mb-3 text-xs text-red-700">{couponError}</p>}
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-text-muted">Sous-total</dt>
              <dd>{formatPrice(subtotalEur)}</dd>
            </div>
            {coupon && (
              <div className="flex justify-between text-accent">
                <dt>Code {coupon.code} ({coupon.label})</dt>
                <dd>-{formatPrice(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-text-muted">Livraison</dt>
              <dd>{shipping === 0 ? "Offerte" : formatPrice(shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd className="font-display font-bold text-accent">{formatPrice(total)}</dd>
            </div>
          </dl>
          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full rounded-lg bg-accent py-3 font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-wait disabled:bg-surface-subtle disabled:text-text-soft"
          >
            {submitting ? "Redirection…" : `Payer ${formatPrice(total)}`}
          </button>
          {error && <p className="mt-3 text-center text-sm text-red-700">{error}</p>}
          <p className="mt-3 text-center text-[11px] text-text-muted">
            Paiement sécurisé — CB, Apple Pay &amp; mobile money. Retours 30 jours.
          </p>
        </aside>
      </form>
    </div>
  );
}
