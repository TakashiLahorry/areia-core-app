import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { CartItem } from "@/types";

interface CartContextValue {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (productId: string, variantId?: string) => void;
  setQty: (productId: string, qty: number, variantId?: string) => void;
  clear: () => void;
  total: number;
  count: number;
}

const CartContext = createContext<CartContextValue | null>(null);

/**
 * Carrinho persistente POR loja (chave inclui tenantId).
 * Cada tenant tem seu próprio carrinho isolado no localStorage.
 */
export function CartProvider({ tenantId, children }: { tenantId: string; children: ReactNode }) {
  const storageKey = `cart:${tenantId}`;
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items, storageKey]);

  const add: CartContextValue["add"] = (item) => {
    setItems((prev) => {
      const idx = prev.findIndex((p) => p.productId === item.productId && p.variantId === item.variantId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
        return next;
      }
      return [...prev, item];
    });
  };

  const remove: CartContextValue["remove"] = (productId, variantId) =>
    setItems((prev) => prev.filter((p) => !(p.productId === productId && p.variantId === variantId)));

  const setQty: CartContextValue["setQty"] = (productId, qty, variantId) =>
    setItems((prev) =>
      prev
        .map((p) => (p.productId === productId && p.variantId === variantId ? { ...p, quantity: Math.max(1, qty) } : p))
    );

  const clear = () => setItems([]);

  const total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, add, remove, setQty, clear, total, count }}>{children}</CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart deve estar dentro de CartProvider");
  return ctx;
}
