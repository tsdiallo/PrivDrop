// Paramètres boutique éditables (frais de port, seuil livraison offerte,
// délais affichés) — stockés dans Setting, avec les valeurs historiques en
// repli. Servis au client par /api/shop-config.

import { db } from "./db";
import { FREE_SHIPPING_THRESHOLD_EUR, SHIPPING_EUR } from "./shipping";

export interface ShopConfig {
  shippingEur: number;
  freeShippingThresholdEur: number;
  deliveryEstimate: string;
}

export const DEFAULT_SHOP_CONFIG: ShopConfig = {
  shippingEur: SHIPPING_EUR,
  freeShippingThresholdEur: FREE_SHIPPING_THRESHOLD_EUR,
  deliveryEstimate: "10–20 jours ouvrés selon la destination",
};

const KEYS = {
  shippingEur: "SHOP_SHIPPING_EUR",
  freeShippingThresholdEur: "SHOP_FREE_SHIPPING_THRESHOLD_EUR",
  deliveryEstimate: "SHOP_DELIVERY_ESTIMATE",
} as const;

export async function getShopConfig(): Promise<ShopConfig> {
  const rows = await db.setting.findMany({
    where: { key: { in: Object.values(KEYS) } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const num = (key: string, fallback: number) => {
    const v = Number(map.get(key));
    return Number.isFinite(v) && v >= 0 ? v : fallback;
  };
  return {
    shippingEur: num(KEYS.shippingEur, DEFAULT_SHOP_CONFIG.shippingEur),
    freeShippingThresholdEur: num(
      KEYS.freeShippingThresholdEur,
      DEFAULT_SHOP_CONFIG.freeShippingThresholdEur,
    ),
    deliveryEstimate: map.get(KEYS.deliveryEstimate) || DEFAULT_SHOP_CONFIG.deliveryEstimate,
  };
}

export async function saveShopConfig(config: ShopConfig): Promise<void> {
  for (const [field, key] of Object.entries(KEYS) as [keyof ShopConfig, string][]) {
    await db.setting.upsert({
      where: { key },
      update: { value: String(config[field]) },
      create: { key, value: String(config[field]) },
    });
  }
}

export function shippingForConfig(subtotalEur: number, config: ShopConfig): number {
  return subtotalEur >= config.freeShippingThresholdEur ? 0 : config.shippingEur;
}
