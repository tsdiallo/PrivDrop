"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { hasPendingCheckout } from "./orders";
import { effectivePrice, type Product, type ProductVariantData } from "./products";

// Panier côté client, persisté en localStorage (ids + quantités seulement).
// Les données produit sont rechargées depuis /api/products : un produit
// dépublié ou un prix modifié dans l'admin est reflété immédiatement.

export { FREE_SHIPPING_THRESHOLD_EUR, SHIPPING_EUR } from "./shipping";

interface StoredLine {
  productId: string;
  variantId: string | null;
  qty: number;
}

export interface CartLine extends StoredLine {
  product: Product;
  variant: ProductVariantData | null;
  unitPriceEur: number;
}

interface CartContextValue {
  lines: CartLine[];
  count: number;
  subtotalEur: number;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (productId: string, variantId?: string | null) => void;
  setQty: (productId: string, variantId: string | null, qty: number) => void;
  remove: (productId: string, variantId: string | null) => void;
  clear: (force?: boolean) => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "privdrop-cart-v2";
const MAX_QTY_PER_LINE = 99;

function sameLine(line: StoredLine, productId: string, variantId: string | null) {
  return line.productId === productId && line.variantId === variantId;
}

function normalizeQty(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(MAX_QTY_PER_LINE, Math.max(0, Math.trunc(value)));
}

/** Ne fait jamais confiance au JSON modifiable depuis les DevTools. */
function parseStoredCart(raw: string): StoredLine[] {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];

  const merged = new Map<string, StoredLine>();
  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object") continue;
    const record = candidate as Record<string, unknown>;
    const productId = typeof record.productId === "string" ? record.productId.trim() : "";
    const variantId =
      record.variantId === null || record.variantId === undefined
        ? null
        : typeof record.variantId === "string"
          ? record.variantId.trim()
          : undefined;
    const qty = typeof record.qty === "number" ? normalizeQty(record.qty) : 0;
    if (!productId || variantId === undefined || qty < 1) continue;

    const key = `${productId}:${variantId ?? ""}`;
    const previous = merged.get(key);
    merged.set(key, {
      productId,
      variantId,
      qty: normalizeQty((previous?.qty ?? 0) + qty),
    });
  }
  return [...merged.values()];
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [stored, setStored] = useState<StoredLine[]>([]);
  const [productMap, setProductMap] = useState<Record<string, Product>>({});
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let initial: StoredLine[] = [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      initial = raw ? parseStoredCart(raw) : [];
    } catch {
      /* stockage indisponible : panier en mémoire seulement */
    }
    // Hydratation après montage pour éviter un mismatch SSR. Le flag séparé
    // empêche l'effet de persistance initial d'écraser le panier avec [].
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStored(initial);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      /* stockage indisponible : panier en mémoire seulement */
    }
  }, [stored, hydrated]);

  // Recharge les données produit manquantes pour les lignes stockées.
  useEffect(() => {
    const missing = [...new Set(stored.map((line) => line.productId))].filter(
      (id) => !productMap[id],
    );
    if (missing.length === 0) return;

    fetch(`/api/products?ids=${encodeURIComponent(missing.join(","))}`)
      .then(async (response) => {
        if (!response.ok) return;
        const { products } = (await response.json()) as { products: Product[] };
        const found = new Set(products.map((product) => product.id));
        setProductMap((previous) => ({
          ...previous,
          ...Object.fromEntries(products.map((product) => [product.id, product])),
        }));
        // Retire uniquement après une réponse serveur valide les produits
        // supprimés/dépubliés. Une panne réseau ne vide donc pas le panier.
        setStored((previous) =>
          previous.filter(
            (line) => !missing.includes(line.productId) || found.has(line.productId),
          ),
        );
      })
      .catch(() => undefined);
  }, [stored, productMap]);

  const add = useCallback((productId: string, variantId: string | null = null) => {
    if (!productId) return;
    setStored((previous) => {
      const line = previous.find((candidate) => sameLine(candidate, productId, variantId));
      return line
        ? previous.map((candidate) =>
            sameLine(candidate, productId, variantId)
              ? { ...candidate, qty: normalizeQty(candidate.qty + 1) }
              : candidate,
          )
        : [...previous, { productId, variantId, qty: 1 }];
    });
    setIsOpen(true);
  }, []);

  const setQty = useCallback((productId: string, variantId: string | null, qty: number) => {
    const normalized = normalizeQty(qty);
    setStored((previous) => {
      if (normalized <= 0) {
        return previous.filter((line) => !sameLine(line, productId, variantId));
      }
      return previous.some((line) => sameLine(line, productId, variantId))
        ? previous.map((line) =>
            sameLine(line, productId, variantId) ? { ...line, qty: normalized } : line,
          )
        : [...previous, { productId, variantId, qty: normalized }];
    });
  }, []);

  const remove = useCallback(
    (productId: string, variantId: string | null) => setQty(productId, variantId, 0),
    [setQty],
  );
  const clear = useCallback((force = false) => {
    // Le checkout historique appelle clear() avant la redirection Stripe/CinetPay.
    // On ignore cet appel tant que la page de confirmation n'a pas validé le statut.
    if (!force && hasPendingCheckout()) return;
    setStored([]);
  }, []);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartContextValue>(() => {
    const lines = stored.flatMap((line) => {
      const product = productMap[line.productId];
      if (!product) return [];
      const variant = line.variantId
        ? (product.variants.find((candidate) => candidate.id === line.variantId) ?? null)
        : null;
      if (line.variantId && !variant) return [];
      return [
        {
          ...line,
          product,
          variant,
          unitPriceEur: effectivePrice(product, line.variantId),
        },
      ];
    });
    return {
      lines,
      count: lines.reduce((count, line) => count + line.qty, 0),
      subtotalEur: lines.reduce(
        (sum, line) => sum + line.qty * line.unitPriceEur,
        0,
      ),
      isOpen,
      open,
      close,
      add,
      setQty,
      remove,
      clear,
    };
  }, [stored, productMap, isOpen, open, close, add, setQty, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart doit être utilisé sous <CartProvider>");
  return context;
}
