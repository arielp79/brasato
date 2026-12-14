import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { PizzaItem } from "../data/menu";
import { halfLine, sanitizeLines, wholeLine, type CartLine } from "../lib/order";

type Notice = { text: string; tick: number } | null;

type CartContextValue = {
  lines: CartLine[];
  count: number;
  total: number;
  notice: Notice;
  addPizza: (pizza: PizzaItem) => void;
  addHalf: (a: PizzaItem, b: PizzaItem) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "brasato-pedido";

function readStoredLines() {
  try {
    return sanitizeLines(JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null"));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(readStoredLines);
  const [notice, setNotice] = useState<Notice>(null);
  const tick = useRef(0);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // El pedido sigue en memoria si el navegador bloquea el almacenamiento.
    }
  }, [lines]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 2400);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const value = useMemo<CartContextValue>(() => {
    const count = lines.reduce((sum, line) => sum + line.quantity, 0);
    const total = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

    function ping(text: string) {
      tick.current += 1;
      setNotice({ text, tick: tick.current });
    }

    function upsert(line: CartLine) {
      setLines((current) => {
        const index = current.findIndex((item) => item.key === line.key);
        if (index === -1) return [...current, line];
        return current.map((item) =>
          item.key === line.key ? { ...line, quantity: Math.min(30, item.quantity + line.quantity) } : item,
        );
      });
    }

    return {
      lines,
      count,
      total,
      notice,
      addPizza(pizza) {
        upsert(wholeLine(pizza));
        ping(`${pizza.name} sumada al pedido`);
      },
      addHalf(a, b) {
        if (a.id === b.id) return;
        upsert(halfLine(a, b));
        ping("Mitad y mitad sumada al pedido");
      },
      setQuantity(key, quantity) {
        setLines((current) =>
          quantity <= 0
            ? current.filter((line) => line.key !== key)
            : current.map((line) => (line.key === key ? { ...line, quantity: Math.min(30, quantity) } : line)),
        );
      },
      remove(key) {
        setLines((current) => current.filter((line) => line.key !== key));
      },
      clear() {
        setLines([]);
      },
    };
  }, [lines, notice]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart debe usarse dentro de CartProvider");
  return value;
}
