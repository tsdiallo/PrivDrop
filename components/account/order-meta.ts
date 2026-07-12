// Métadonnées partagées des commandes côté client (liste, détail, aperçu).

export type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

export interface CustomerOrder {
  reference: string;
  createdAt: string;
  status: OrderStatus;
  demo: boolean;
  method: "card" | "momo" | "paypal";
  customer: { name: string; email: string; address: string; city: string; country: string };
  lines: {
    productId: string;
    variantId: string | null;
    title: string;
    variantTitle: string | null;
    qty: number;
    priceEur: number;
  }[];
  subtotalEur: number;
  shippingEur: number;
  totalEur: number;
  tracking: string | null;
  returnRequest: {
    status: "requested" | "approved" | "refused" | "refunded";
    reason: string;
    createdAt: string;
  } | null;
}

export const returnStatusMeta: Record<
  NonNullable<CustomerOrder["returnRequest"]>["status"],
  { label: string; className: string }
> = {
  requested: {
    label: "Retour demandé — en cours d'examen",
    className: "bg-gold-500/15 text-gold-400",
  },
  approved: {
    label: "Retour approuvé — renvoie le colis",
    className: "bg-blood-600/15 text-blood-400",
  },
  refused: { label: "Retour refusé", className: "bg-ink-700 text-bone-300/60" },
  refunded: { label: "Remboursée", className: "bg-emerald-500/15 text-emerald-400" },
};

export const statusMeta: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: "En attente de paiement", className: "bg-ink-700 text-bone-300" },
  paid: { label: "Payée — en préparation", className: "bg-gold-500/15 text-gold-400" },
  shipped: { label: "Expédiée", className: "bg-blood-600/15 text-blood-400" },
  delivered: { label: "Livrée", className: "bg-emerald-500/15 text-emerald-400" },
  cancelled: { label: "Annulée", className: "bg-ink-700 text-bone-300/60" },
};

export const methodLabel: Record<CustomerOrder["method"], string> = {
  card: "Carte bancaire",
  momo: "Mobile money",
  paypal: "PayPal",
};

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", { dateStyle: "long" });
}
