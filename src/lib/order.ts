import { PIZZAS_MENU, type PizzaItem } from "../data/menu";
import { formatPizzaId } from "./format";

export type CartLine = {
  key: string;
  kind: "whole" | "half";
  title: string;
  detail: string;
  unitPrice: number;
  quantity: number;
};

const menuById = new Map(PIZZAS_MENU.map((pizza) => [pizza.id, pizza]));

export function halfUnitPrice(a: PizzaItem, b: PizzaItem) {
  return (a.price + b.price) / 2;
}

export function wholeLine(pizza: PizzaItem): CartLine {
  return {
    key: `whole:${pizza.id}`,
    kind: "whole",
    title: `${formatPizzaId(pizza.id)}. ${pizza.name}`,
    detail: pizza.ingredients,
    unitPrice: pizza.price,
    quantity: 1,
  };
}

export function halfLine(a: PizzaItem, b: PizzaItem): CartLine {
  const [first, second] = [a, b].sort((left, right) => left.id - right.id);
  return {
    key: `half:${first.id}:${second.id}`,
    kind: "half",
    title: "Mitad y mitad",
    detail: `${formatPizzaId(a.id)}. ${a.name} / ${formatPizzaId(b.id)}. ${b.name}`,
    unitPrice: halfUnitPrice(a, b),
    quantity: 1,
  };
}

export function sanitizeLines(input: unknown): CartLine[] {
  if (!Array.isArray(input)) return [];

  const merged = new Map<string, CartLine>();

  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const key = (item as { key?: unknown }).key;
    const quantityRaw = (item as { quantity?: unknown }).quantity;
    if (typeof key !== "string" || typeof quantityRaw !== "number" || !Number.isFinite(quantityRaw)) {
      continue;
    }

    const quantity = Math.max(1, Math.min(30, Math.round(quantityRaw)));
    let line: CartLine | null = null;

    if (key.startsWith("whole:")) {
      const pizza = menuById.get(Number(key.slice("whole:".length)));
      if (!pizza) continue;
      line = { ...wholeLine(pizza), quantity };
    } else if (key.startsWith("half:")) {
      const [, leftId, rightId] = key.split(":");
      const left = menuById.get(Number(leftId));
      const right = menuById.get(Number(rightId));
      if (!left || !right || left.id === right.id) continue;
      line = { ...halfLine(left, right), quantity };
    }

    if (!line) continue;
    const existing = merged.get(line.key);
    if (existing) {
      existing.quantity = Math.min(30, existing.quantity + line.quantity);
    } else {
      merged.set(line.key, line);
    }
  }

  return [...merged.values()];
}
