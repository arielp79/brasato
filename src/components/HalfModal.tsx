import { useEffect, useId, useMemo, useRef, useState } from "react";
import { PIZZAS_MENU, type PizzaItem } from "../data/menu";
import { useCart } from "../context/CartContext";
import { formatARS, formatPizzaId, normalizeSearch } from "../lib/format";
import { halfUnitPrice } from "../lib/order";

type HalfModalProps = {
  open: boolean;
  seedId: number | null;
  onClose: () => void;
  onAdded: () => void;
};

type Slot = "A" | "B";

export function HalfModal({ open, seedId, onClose, onAdded }: HalfModalProps) {
  const { addHalf } = useCart();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [slotA, setSlotA] = useState<PizzaItem | null>(null);
  const [slotB, setSlotB] = useState<PizzaItem | null>(null);
  const [active, setActive] = useState<Slot>("A");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const seed = seedId == null ? null : (PIZZAS_MENU.find((pizza) => pizza.id === seedId) ?? null);
    setSlotA(seed);
    setSlotB(null);
    setActive(seed ? "B" : "A");
    setQuery("");
  }, [open, seedId]);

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

  const filtered = useMemo(() => {
    const needle = normalizeSearch(query.trim());
    if (!needle) return PIZZAS_MENU;
    return PIZZAS_MENU.filter((pizza) =>
      normalizeSearch(`${formatPizzaId(pizza.id)} ${pizza.name} ${pizza.ingredients}`).includes(needle),
    );
  }, [query]);

  if (!open) return null;

  const ready = slotA != null && slotB != null;
  const price = ready ? halfUnitPrice(slotA, slotB) : null;

  function assign(pizza: PizzaItem) {
    if (active === "A") {
      setSlotA(pizza);
      if (slotB?.id === pizza.id) setSlotB(null);
      if (!slotB || slotB.id === pizza.id) setActive("B");
      return;
    }
    setSlotB(pizza);
    if (slotA?.id === pizza.id) setSlotA(null);
    if (!slotA || slotA.id === pizza.id) setActive("A");
  }

  function confirm() {
    if (!slotA || !slotB) return;
    addHalf(slotA, slotB);
    onAdded();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center sm:p-4" onClick={onClose}>
      <div
        data-dialog
        className="flex h-dvh w-full max-w-5xl flex-col bg-[#121214] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-cream sm:h-[min(820px,calc(100dvh-2rem))] sm:rounded-3xl sm:border sm:border-cream/10 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[0.72rem] tracking-[0.2em] text-accent uppercase">Carta</p>
            <h2 id={titleId} className="font-serif text-3xl leading-none font-medium sm:text-4xl md:text-5xl">
              Mitad y mitad
            </h2>
          </div>
          <button type="button" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-3xl leading-none" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </header>

        <p className="mt-2 text-sm text-cream/65">Elegí dos variedades. El precio es el promedio de las dos mitades.</p>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <SlotButton
            label="Mitad A"
            pizza={slotA}
            active={active === "A"}
            onSelect={() => setActive("A")}
            onClear={() => {
              setSlotA(null);
              setActive("A");
            }}
          />
          <SlotButton
            label="Mitad B"
            pizza={slotB}
            active={active === "B"}
            onSelect={() => setActive("B")}
            onClear={() => {
              setSlotB(null);
              setActive("B");
            }}
          />
        </div>

        <div className="mt-4 grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] gap-4 md:grid-cols-[1.35fr_0.8fr]">
          <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-3">
            <input
              className="min-h-12 w-full rounded-xl border border-cream/15 bg-ink px-4 text-base text-cream outline-none"
              type="search"
              value={query}
              placeholder="Buscar variedad"
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Buscar variedad"
            />
            <div className="overflow-auto">
              {filtered.length === 0 ? <p className="text-cream/60">Ninguna variedad coincide.</p> : null}
              {filtered.map((pizza) => {
                const mark = pizza.id === slotA?.id ? "A" : pizza.id === slotB?.id ? "B" : "";
                return (
                  <button
                    key={pizza.id}
                    type="button"
                    className={`w-full border-t border-cream/10 px-1 py-3.5 text-left ${mark ? "bg-accent/10" : ""}`}
                    onClick={() => assign(pizza)}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="font-serif text-lg text-accent">{formatPizzaId(pizza.id)}</span>
                      <span className="inline-flex items-center gap-2 font-serif text-lg">
                        {mark ? (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs text-cream">{mark}</span>
                        ) : null}
                        {formatARS(pizza.price)}
                      </span>
                    </span>
                    <strong className="mt-1 block font-medium">{pizza.name}</strong>
                    <small className="mt-0.5 block text-cream/55">{pizza.ingredients}</small>
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="hidden border-t border-cream/10 pt-3 md:block md:border-t-0 md:border-l md:pt-0 md:pl-4">
            <p className="text-[0.72rem] tracking-[0.18em] text-accent uppercase">Esta pizza</p>
            <ul className="mt-3 grid list-none gap-3 p-0">
              <li>
                <span className="text-[0.68rem] tracking-[0.14em] text-accent uppercase">Mitad A</span>
                <strong className="block">{slotA ? slotA.name : "Sin elegir"}</strong>
                {slotA ? <em className="text-cream/70 not-italic">{formatARS(slotA.price)}</em> : null}
              </li>
              <li>
                <span className="text-[0.68rem] tracking-[0.14em] text-accent uppercase">Mitad B</span>
                <strong className="block">{slotB ? slotB.name : "Sin elegir"}</strong>
                {slotB ? <em className="text-cream/70 not-italic">{formatARS(slotB.price)}</em> : null}
              </li>
            </ul>
            <p className="mt-4 font-serif text-4xl">{price == null ? "Elegí las dos mitades" : formatARS(price)}</p>
            {ready && slotA && slotB ? (
              <p className="mt-1 text-sm text-cream/60">
                ({formatARS(slotA.price)} + {formatARS(slotB.price)}) / 2
              </p>
            ) : null}
            <button
              type="button"
              className="mt-4 min-h-12 w-full rounded-full bg-accent px-5 text-cream disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!ready}
              onClick={confirm}
            >
              {price == null ? "Sumar al pedido" : `Sumar · ${formatARS(price)}`}
            </button>
          </aside>
        </div>

        <div className="mt-3 flex items-center gap-3 border-t border-cream/10 pt-3 md:hidden">
          <div className="min-w-[5.5rem]">
            <p className="text-[0.68rem] tracking-[0.14em] text-cream/50 uppercase">Promedio</p>
            <p className="font-serif text-2xl leading-none">{price == null ? "—" : formatARS(price)}</p>
          </div>
          <button
            type="button"
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-accent px-5 text-cream disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!ready}
            onClick={confirm}
          >
            Sumar al pedido
          </button>
        </div>
      </div>
    </div>
  );
}

function SlotButton({
  label,
  pizza,
  active,
  onSelect,
  onClear,
}: {
  label: string;
  pizza: PizzaItem | null;
  active: boolean;
  onSelect: () => void;
  onClear: () => void;
}) {
  return (
    <div className={`flex min-h-14 items-stretch gap-2 rounded-2xl border p-2 ${active ? "border-accent bg-white/[0.03]" : "border-cream/15"}`}>
      <button type="button" className="min-h-11 flex-1 px-2 py-1 text-left" onClick={onSelect}>
        <span className="block text-[0.68rem] tracking-[0.14em] text-accent uppercase">{label}</span>
        <strong className="block font-medium">{pizza ? pizza.name : "Elegí una variedad"}</strong>
      </button>
      {pizza ? (
        <button type="button" className="inline-flex min-h-11 items-center px-3 text-sm text-cream/55" onClick={onClear}>
          Quitar
        </button>
      ) : null}
    </div>
  );
}
