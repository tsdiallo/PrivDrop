"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { products, type Product } from "./products";

// Panier côté client, persisté en localStorage.
// À l'intégration paiement, le checkout lira ces lignes pour créer la
// session Stripe / CinetPay côté serveur.

export { FREE_SHIPPING_THRESHOLD_EUR, SHIPPING_EUR } from "./shipping";

interface StoredLine {
  productId: string;
  qty: number;
}

export interface CartLine extends StoredLine {
  product: Product;
}

interface CartContextValue {
  lines: CartLine[];
  count: number;
  subtotalEur: number;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (productId: string) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "privdrop-cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [stored, setStored] = useState<StoredLine[]>([]);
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

  const add = useCallback((productId: string) => {
    setStored((prev) => {
      const line = prev.find((l) => l.productId === productId);
      return line
        ? prev.map((l) => (l.productId === productId ? { ...l, qty: l.qty + 1 } : l))
        : [...prev, { productId, qty: 1 }];
    });
    setIsOpen(true);
  }, []);

  const setQty = useCallback((productId: string, qty: number) => {
    setStored((prev) => {
      if (qty <= 0) return prev.filter((l) => l.productId !== productId);
      return prev.some((l) => l.productId === productId)
        ? prev.map((l) => (l.productId === productId ? { ...l, qty } : l))
        : [...prev, { productId, qty }];
    });
  }, []);

  const remove = useCallback(
    (productId: string) => setQty(productId, 0),
    [setQty],
  );
  const clear = useCallback(() => setStored([]), []);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartContextValue>(() => {
    const lines = stored.flatMap((l) => {
      const product = products.find((p) => p.id === l.productId);
      return product ? [{ ...l, product }] : [];
    });
    return {
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotalEur: lines.reduce((sum, l) => sum + l.qty * l.product.priceEur, 0),
      isOpen,
      open,
      close,
      add,
      setQty,
      remove,
      clear,
    };
  }, [stored, isOpen, open, close, add, setQty, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé sous <CartProvider>");
  return ctx;
}
