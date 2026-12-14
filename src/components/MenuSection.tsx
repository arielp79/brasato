import { BRASATO_INFO, PIZZAS_MENU } from "../data/menu";
import { useCart } from "../context/CartContext";
import { formatARS, formatPizzaId } from "../lib/format";

type MenuSectionProps = {
  onOpenHalf: (pizzaId?: number) => void;
};

export function MenuSection({ onOpenHalf }: MenuSectionProps) {
  const { addPizza } = useCart();

  return (
    <section id="carta" className="scroll-mt-24 bg-ink px-4 py-16 text-cream sm:px-5 md:py-24">
      <div className="mx-auto w-[min(1120px,100%)]">
        <div className="grid items-end gap-6 md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-[0.72rem] tracking-[0.22em] text-accent uppercase">Carta completa</p>
            <h2 className="mt-3 font-serif text-[clamp(3rem,7vw,5.4rem)] leading-[0.9] font-medium">La carta</h2>
          </div>
          <p className="max-w-xl text-lg text-cream/75">{BRASATO_INFO.baseDescription}</p>
        </div>

        <div className="mt-12">
          {PIZZAS_MENU.map((pizza) => (
            <article key={pizza.id} className="grid grid-cols-[2.6rem_minmax(0,1fr)] gap-3 border-t border-cream/15 py-5 sm:grid-cols-[3.4rem_minmax(0,1fr)] sm:gap-4 sm:py-6">
              <span className="font-serif text-2xl text-accent">{formatPizzaId(pizza.id)}</span>
              <div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <h3 className="font-serif text-[clamp(1.5rem,2vw,2rem)] leading-tight font-medium">
                    {pizza.name}
                    {pizza.featuredInScroll ? (
                      <em className="mt-1 block w-fit font-sans text-[0.68rem] tracking-[0.14em] text-accent not-italic uppercase sm:mt-0 sm:ml-2 sm:inline">
                        Destacada
                      </em>
                    ) : null}
                  </h3>
                  <strong className="font-serif text-2xl font-medium">{formatARS(pizza.price)}</strong>
                </div>
                <p className="mt-2 text-cream/65">{pizza.ingredients}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 text-sm text-cream"
                    onClick={() => addPizza(pizza)}
                  >
                    Sumar
                  </button>
                  <button
                    type="button"
                    className="inline-flex min-h-11 items-center justify-center rounded-full border border-cream/25 px-5 text-sm"
                    onClick={() => onOpenHalf(pizza.id)}
                  >
                    Mitad y mitad
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
