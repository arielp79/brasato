import { useEffect, useMemo, useRef, useState } from "react";
import { PIZZAS_MENU, scrollPizzas, type PizzaItem } from "../../data/menu";
import { useCart } from "../../context/CartContext";
import { formatARS } from "../../lib/format";
import { publicAsset } from "../../lib/frames";

type FilterId = "todas" | "clasicas" | "especiales";

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "clasicas", label: "Clásicas" },
  { id: "especiales", label: "Especiales" },
];

type MobileCartaProps = {
  onOpenHalf: (pizzaId?: number) => void;
};

function isEspecial(pizza: PizzaItem) {
  return Boolean(pizza.featuredInScroll);
}

function cardNumber(index: number) {
  return `N° ${String(index + 1).padStart(2, "0")}`;
}

export function MobileCarta({ onOpenHalf }: MobileCartaProps) {
  const { addPizza } = useCart();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<FilterId>("todas");
  const [active, setActive] = useState(0);

  const pizzas = useMemo(() => {
    if (filter === "especiales") return scrollPizzas();
    if (filter === "clasicas") return PIZZAS_MENU.filter((pizza) => !isEspecial(pizza));
    return [...scrollPizzas(), ...PIZZAS_MENU.filter((pizza) => !isEspecial(pizza))];
  }, [filter]);

  useEffect(() => {
    setActive(0);
    scrollerRef.current?.scrollTo({ left: 0, behavior: "instant" });
  }, [filter]);

  const syncActive = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const cards = [...scroller.querySelectorAll<HTMLElement>("[data-mobile-card]")];
    if (!cards.length) return;
    const center = scroller.scrollLeft + scroller.clientWidth / 2;
    let nearest = 0;
    let best = Number.POSITIVE_INFINITY;
    cards.forEach((card, index) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const distance = Math.abs(cardCenter - center);
      if (distance < best) {
        best = distance;
        nearest = index;
      }
    });
    setActive(nearest);
  };

  const goTo = (index: number) => {
    const scroller = scrollerRef.current;
    const card = scroller?.querySelectorAll<HTMLElement>("[data-mobile-card]")[index];
    if (!scroller || !card) return;
    const left = card.offsetLeft - (scroller.clientWidth - card.offsetWidth) / 2;
    scroller.scrollTo({ left, behavior: "smooth" });
  };

  return (
    <section id="carta" className="mobile-carta">
      <header className="mobile-carta-head">
        <p>Carta completa</p>
        <h2>La carta</h2>
        <div className="mobile-filters" role="tablist" aria-label="Filtrar pizzas">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={filter === item.id ? "is-active" : ""}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <div className="mobile-carousel-wrap">
        <button
          type="button"
          className="mobile-carousel-arrow is-prev"
          onClick={() => goTo(Math.max(0, active - 1))}
          disabled={active <= 0}
          aria-label="Pizza anterior"
        >
          ‹
        </button>
        <div ref={scrollerRef} className="mobile-carousel" onScroll={syncActive}>
          {pizzas.map((pizza, index) => (
            <article key={pizza.id} data-mobile-card className="mobile-card">
              <div className="mobile-card-visual">
                <span className="mobile-card-glow" aria-hidden="true" />
                {pizza.image ? (
                  <img src={publicAsset(pizza.image)} alt={pizza.name} />
                ) : (
                  <div className="mobile-card-fallback">{cardNumber(index)}</div>
                )}
              </div>
              <div className="mobile-card-body">
                <p className="mobile-card-num">{cardNumber(index)}</p>
                <h3>{pizza.name}</h3>
                <p className="mobile-card-desc">{pizza.ingredients}</p>
                <strong>{formatARS(pizza.price)}</strong>
                <div className="mobile-card-actions">
                  <button type="button" className="mobile-card-add" onClick={() => addPizza(pizza)}>
                    Sumar
                  </button>
                  <button type="button" className="mobile-card-half" onClick={() => onOpenHalf(pizza.id)}>
                    Mitad y mitad
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        <button
          type="button"
          className="mobile-carousel-arrow is-next"
          onClick={() => goTo(Math.min(pizzas.length - 1, active + 1))}
          disabled={active >= pizzas.length - 1}
          aria-label="Pizza siguiente"
        >
          ›
        </button>
      </div>

      <div className="mobile-dots" role="tablist" aria-label="Pizzas de la carta">
        {pizzas.map((pizza, index) => (
          <button
            key={pizza.id}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-label={`${cardNumber(index)} ${pizza.name}`}
            className={index === active ? "is-active" : ""}
            onClick={() => goTo(index)}
          />
        ))}
      </div>
    </section>
  );
}
