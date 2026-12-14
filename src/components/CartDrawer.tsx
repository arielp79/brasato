import { useEffect, useId, useRef } from "react";
import { BRASATO_INFO } from "../data/menu";
import { useCart } from "../context/CartContext";
import { formatARS, formatPhone } from "../lib/format";
import { buildWhatsAppUrl } from "../lib/whatsapp";

type CartDrawerProps = {
  open: boolean;
  onClose: () => void;
  onOpenHalf: () => void;
};

export function CartDrawer({ open, onClose, onOpenHalf }: CartDrawerProps) {
  const { lines, total, setQuantity, remove, clear } = useCart();
  const titleId = useId();
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const checkout = lines.length > 0 ? buildWhatsAppUrl(lines, total) : "";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={onClose}>
      <aside
        data-dialog
        className="flex h-dvh w-full max-w-md flex-col bg-[#101012] px-5 py-6 text-cream"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between">
          <h2 id={titleId} className="font-serif text-4xl font-medium">
            Tu pedido
          </h2>
          <button type="button" className="h-10 w-10 text-3xl leading-none" onClick={onClose} aria-label="Cerrar pedido">
            ×
          </button>
        </header>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col justify-center gap-3">
            <p>Todavía no sumaste pizzas.</p>
            <a className="rounded-full border border-cream/25 px-5 py-3 text-center" href="#carta" onClick={onClose}>
              Ver la carta
            </a>
            <button type="button" className="rounded-full bg-accent px-5 py-3 text-cream" onClick={onOpenHalf}>
              Armar mitad y mitad
            </button>
          </div>
        ) : (
          <ul className="mt-4 flex-1 list-none overflow-auto p-0">
            {lines.map((line) => (
              <li key={line.key} className="grid grid-cols-[1fr_auto] gap-3 border-t border-cream/10 py-4">
                <div>
                  <strong>{line.title}</strong>
                  <p className="mt-1 text-sm text-cream/60">{line.detail}</p>
                  {line.quantity > 1 ? <small className="text-cream/50">{formatARS(line.unitPrice)} c/u</small> : null}
                </div>
                <div className="text-right">
                  <strong>{formatARS(line.unitPrice * line.quantity)}</strong>
                  <div className="mt-2 inline-flex items-center gap-2">
                    <button
                      type="button"
                      className="h-8 w-8 rounded-full border border-cream/20"
                      onClick={() => setQuantity(line.key, line.quantity - 1)}
                      aria-label={`Quitar una ${line.title}`}
                    >
                      −
                    </button>
                    <span>{line.quantity}</span>
                    <button
                      type="button"
                      className="h-8 w-8 rounded-full border border-cream/20"
                      onClick={() => setQuantity(line.key, line.quantity + 1)}
                      aria-label={`Sumar una ${line.title}`}
                    >
                      +
                    </button>
                  </div>
                  <button type="button" className="mt-2 block text-sm text-cream/50" onClick={() => remove(line.key)}>
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <footer className="grid gap-3 pt-3">
          <div className="flex items-baseline justify-between font-serif text-3xl">
            <span>Total</span>
            <strong className="font-medium">{formatARS(total)}</strong>
          </div>
          {checkout ? (
            <a className="rounded-full bg-accent px-5 py-3 text-center text-cream" href={checkout} target="_blank" rel="noopener noreferrer">
              Pedir por WhatsApp
            </a>
          ) : (
            <button type="button" className="rounded-full bg-accent px-5 py-3 text-cream opacity-40" disabled>
              Pedir por WhatsApp
            </button>
          )}
          <p className="text-center text-xs tracking-wide text-cream/50">
            {BRASATO_INFO.handle} · {formatPhone(BRASATO_INFO.phone)}
          </p>
          {lines.length > 0 ? (
            <button type="button" className="text-sm text-cream/50" onClick={clear}>
              Vaciar pedido
            </button>
          ) : null}
        </footer>
      </aside>
    </div>
  );
}
