// Règles de prix du dropshipping : markup par défaut appliqué à l'import et
// seuil de marge minimale qui déclenche les alertes du back office.

import { db } from "./db";

const MARKUP_KEY = "PRICING_MARKUP";
const MIN_MARGIN_KEY = "PRICING_MIN_MARGIN_PCT";

export interface PricingRules {
  /** Multiplicateur appliqué au coût total pour suggérer le prix de vente. */
  markup: number;
  /** Marge minimale (en % du prix de vente) sous laquelle on alerte. */
  minMarginPct: number;
}

export const DEFAULT_RULES: PricingRules = { markup: 2.5, minMarginPct: 30 };

export async function getPricingRules(): Promise<PricingRules> {
  const rows = await db.setting.findMany({
    where: { key: { in: [MARKUP_KEY, MIN_MARGIN_KEY] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const markup = Number(map.get(MARKUP_KEY));
  const minMarginPct = Number(map.get(MIN_MARGIN_KEY));
  return {
    markup: Number.isFinite(markup) && markup > 0 ? markup : DEFAULT_RULES.markup,
    minMarginPct:
      Number.isFinite(minMarginPct) && minMarginPct >= 0
        ? minMarginPct
        : DEFAULT_RULES.minMarginPct,
  };
}

export async function savePricingRules(rules: PricingRules): Promise<void> {
  for (const [key, value] of [
    [MARKUP_KEY, rules.markup],
    [MIN_MARGIN_KEY, rules.minMarginPct],
  ] as const) {
    await db.setting.upsert({
      where: { key },
      update: { value: String(value) },
      create: { key, value: String(value) },
    });
  }
}

/** Prix de vente suggéré : coût total × markup, arrondi en prix psychologique (x,90). */
export function suggestPrice(totalCostEur: number, markup: number): number {
  const raw = totalCostEur * markup;
  return Math.max(Math.ceil(raw) - 0.1, 0.9);
}

/** Marge en % du prix de vente (null si pas de coût connu). */
export function marginPct(priceEur: number, totalCostEur: number | null): number | null {
  if (totalCostEur === null || priceEur <= 0) return null;
  return Math.round(((priceEur - totalCostEur) / priceEur) * 1000) / 10;
}
