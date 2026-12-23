import { useEffect, useId, useRef, useState } from "react";
import { useCart } from "../../context/CartContext";
import { formatARS } from "../../lib/format";
import { buildWhatsAppUrl } from "../../lib/whatsapp";

type MobileCartSheetProps = {
  open: boolean;
  onClose: () => void;
};

export function MobileCartSheet({ open, onClose }: MobileCartSheetProps) {
  const { lines, count, total, setQuantity, remove } = useCart();
  const titleId = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const dragStart = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const checkout = lines.length > 0 ? buildWhatsAppUrl(lines, total) : "";

  return (
    <div className="mobile-sheet-overlay" onClick={onClose}>
      <aside
        data-dialog
        className="mobile-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        ref={dialogRef}
        style={{ transform: `translate3d(0, ${dragY}px, 0)` }}
        onClick={(event) => event.stopPropagation()}
        onTouchStart={(event) => {
          dragStart.current = event.touches[0]?.clientY ?? null;
        }}
        onTouchMove={(event) => {
          if (dragStart.current == null) return;
          const delta = (event.touches[0]?.clientY ?? dragStart.current) - dragStart.current;
          setDragY(Math.max(0, delta));
        }}
        onTouchEnd={() => {
          if (dragY > 90) onClose();
          setDragY(0);
          dragStart.current = null;
        }}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        <header className="mobile-sheet-head">
          <h2 id={titleId}>Tu pedido ({count})</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar pedido">
            ×
          </button>
        </header>

        {lines.length === 0 ? (
          <p className="mobile-sheet-empty">Todavía no sumaste pizzas.</p>
        ) : (
          <ul className="mobile-sheet-list">
            {lines.map((line) => (
              <li key={line.key}>
                <div>
                  <strong>{line.title}</strong>
                  <p>{line.detail}</p>
                </div>
                <div className="mobile-sheet-line">
                  <strong>{formatARS(line.unitPrice * line.quantity)}</strong>
                  <div className="mobile-sheet-qty">
                    <button type="button" onClick={() => setQuantity(line.key, line.quantity - 1)} aria-label={`Quitar una ${line.title}`}>
                      −
                    </button>
                    <span>{line.quantity}</span>
                    <button type="button" onClick={() => setQuantity(line.key, line.quantity + 1)} aria-label={`Sumar una ${line.title}`}>
                      +
                    </button>
                  </div>
                  <button type="button" className="mobile-sheet-remove" onClick={() => remove(line.key)}>
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <footer className="mobile-sheet-foot">
          <div className="mobile-sheet-total">
            <span>Total</span>
            <strong>{formatARS(total)}</strong>
          </div>
          {checkout ? (
            <a className="mobile-sheet-wa" href={checkout} target="_blank" rel="noopener noreferrer">
              Pedir por WhatsApp
            </a>
          ) : (
            <button type="button" className="mobile-sheet-wa" disabled>
              Pedir por WhatsApp
            </button>
          )}
        </footer>
      </aside>
    </div>
  );
}
