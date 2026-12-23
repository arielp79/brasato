import { useEffect, useId, useRef } from "react";
import { PIZZAS_MENU, type PizzaItem } from "../data/menu";
import { useCart } from "../context/CartContext";
import { formatARS, formatPizzaId } from "../lib/format";
import { publicAsset } from "../lib/frames";

type MenuListModalProps = {
  open: boolean;
  onClose: () => void;
  onOpenHalf: (pizzaId?: number) => void;
};

export function MenuListModal({ open, onClose, onOpenHalf }: MenuListModalProps) {
  const { addPizza } = useCart();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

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

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        data-dialog
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="flex h-[min(860px,100dvh)] w-full max-w-3xl flex-col rounded-t-3xl border border-cream/10 bg-[#121214] text-cream sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6">
          <div>
            <p className="text-[0.72rem] tracking-[0.2em] text-cream/60 uppercase">Carta completa</p>
            <h2 id={titleId} className="font-serif text-4xl leading-none font-medium">
              Lista completa
            </h2>
          </div>
          <button type="button" className="h-10 w-10 text-3xl leading-none" onClick={onClose} aria-label="Cerrar lista">
            ×
          </button>
        </header>
        <ul className="mt-4 flex-1 list-none overflow-auto px-5 pb-6 sm:px-6">
          {PIZZAS_MENU.map((pizza) => (
            <MenuListRow key={pizza.id} pizza={pizza} onAdd={() => addPizza(pizza)} onOpenHalf={() => onOpenHalf(pizza.id)} />
          ))}
        </ul>
      </div>
    </div>
  );
}

function MenuListRow({
  pizza,
  onAdd,
  onOpenHalf,
}: {
  pizza: PizzaItem;
  onAdd: () => void;
  onOpenHalf: () => void;
}) {
  return (
    <li className="grid grid-cols-[auto_1fr] gap-3 border-t border-cream/10 py-4 sm:grid-cols-[4.5rem_1fr_auto]">
      {pizza.image ? (
        <img
          src={publicAsset(pizza.image)}
          alt=""
          className="h-14 w-14 rounded-full object-cover [mask-image:radial-gradient(ellipse_64%_56%_at_50%_50%,#000_74%,transparent_86%)] sm:h-16 sm:w-16"
        />
      ) : (
        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-cream/15 font-serif text-cream/70 sm:h-16 sm:w-16">
          {formatPizzaId(pizza.id)}
        </span>
      )}
      <div>
        <p className="text-[0.68rem] tracking-[0.18em] text-cream/55">{formatPizzaId(pizza.id)}</p>
        <strong className="mt-1 block font-medium">{pizza.name}</strong>
        <p className="mt-1 text-sm text-cream/65">{pizza.ingredients}</p>
        <p className="mt-2 font-serif text-xl sm:hidden">{formatARS(pizza.price)}</p>
        <div className="mt-3 flex flex-wrap gap-2 sm:hidden">
          <button type="button" className="rounded-full bg-cream px-4 py-2 text-sm text-ink" onClick={onAdd}>
            Sumar
          </button>
          <button type="button" className="rounded-full border border-cream/35 px-4 py-2 text-sm" onClick={onOpenHalf}>
            Mitad y mitad
          </button>
        </div>
      </div>
      <div className="hidden flex-col items-end gap-2 sm:flex">
        <strong className="font-serif text-2xl font-medium">{formatARS(pizza.price)}</strong>
        <button type="button" className="rounded-full bg-cream px-4 py-2 text-sm text-ink" onClick={onAdd}>
          Sumar
        </button>
        <button type="button" className="rounded-full border border-cream/35 px-4 py-2 text-sm" onClick={onOpenHalf}>
          Mitad y mitad
        </button>
      </div>
    </li>
  );
}
