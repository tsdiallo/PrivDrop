"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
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
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "privdrop-cart-v2";

function sameLine(a: StoredLine, productId: string, variantId: string | null) {
  return a.productId === productId && a.variantId === variantId;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [stored, setStored] = useState<StoredLine[]>([]);
  const [productMap, setProductMap] = useState<Record<string, Product>>({});
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // Hydratation depuis localStorage après montage : un initialiseur
      // paresseux provoquerait un mismatch SSR (window absent au prerender).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setStored(JSON.parse(raw));
    } catch {
      /* stockage indisponible : panier en mémoire seulement */
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      /* idem */
    }
  }, [stored]);

  // Recharge les données produit manquantes pour les lignes stockées.
  useEffect(() => {
    const missing = [...new Set(stored.map((l) => l.productId))].filter(
      (id) => !productMap[id],
    );
    if (missing.length === 0) return;
    fetch(`/api/products?ids=${missing.join(",")}`)
      .then(async (res) => {
        if (!res.ok) return;
        const { products } = (await res.json()) as { products: Product[] };
        setProductMap((prev) => ({
          ...prev,
          ...Object.fromEntries(products.map((p) => [p.id, p])),
        }));
      })
      .catch(() => undefined);
  }, [stored, productMap]);

  const add = useCallback((productId: string, variantId: string | null = null) => {
    setStored((prev) => {
      const line = prev.find((l) => sameLine(l, productId, variantId));
      return line
        ? prev.map((l) => (sameLine(l, productId, variantId) ? { ...l, qty: l.qty + 1 } : l))
        : [...prev, { productId, variantId, qty: 1 }];
    });
    setIsOpen(true);
  }, []);

  const setQty = useCallback((productId: string, variantId: string | null, qty: number) => {
    setStored((prev) => {
      if (qty <= 0) return prev.filter((l) => !sameLine(l, productId, variantId));
      return prev.some((l) => sameLine(l, productId, variantId))
        ? prev.map((l) => (sameLine(l, productId, variantId) ? { ...l, qty } : l))
        : [...prev, { productId, variantId, qty }];
    });
  }, []);

  const remove = useCallback(
    (productId: string, variantId: string | null) => setQty(productId, variantId, 0),
    [setQty],
  );
  const clear = useCallback(() => setStored([]), []);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartContextValue>(() => {
    const lines = stored.flatMap((l) => {
      const product = productMap[l.productId];
      if (!product) return [];
      const variant = l.variantId
        ? (product.variants.find((v) => v.id === l.variantId) ?? null)
        : null;
      if (l.variantId && !variant) return [];
      return [{ ...l, product, variant, unitPriceEur: effectivePrice(product, l.variantId) }];
    });
    return {
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotalEur: lines.reduce((sum, l) => sum + l.qty * l.unitPriceEur, 0),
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
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé sous <CartProvider>");
  return ctx;
}
