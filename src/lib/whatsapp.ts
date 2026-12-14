import { BRASATO_INFO } from "../data/menu";
import { formatARS } from "./format";
import type { CartLine } from "./order";

export function buildOrderMessage(lines: CartLine[], total: number) {
  const items = lines.map((line) => {
    const rows = [`${line.quantity} × ${line.title}`];
    if (line.kind === "half") rows.push(line.detail);
    rows.push(formatARS(line.unitPrice * line.quantity));
    return rows.join("\n");
  });

  return [
    `Hola, ${BRASATO_INFO.brandName}. Quiero hacer un pedido en ${BRASATO_INFO.city}:`,
    "",
    items.join("\n\n"),
    "",
    `Total: ${formatARS(total)}`,
  ].join("\n");
}

export function buildWhatsAppUrl(lines: CartLine[], total: number) {
  const text = encodeURIComponent(buildOrderMessage(lines, total));
  return `https://wa.me/${BRASATO_INFO.whatsappNumber}?text=${text}`;
}

export function whatsAppChatUrl() {
  return `https://wa.me/${BRASATO_INFO.whatsappNumber}`;
}
