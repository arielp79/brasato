import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRASATO_INFO, scrollPizzas, type PizzaItem } from "../data/menu";
import { useCart } from "../context/CartContext";
import { formatARS, formatPizzaId } from "../lib/format";
import { publicAsset } from "../lib/frames";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const STAGE_COUNT = 8;
const MOBILE_MAX = 768;

type ScrollytellingProps = {
  onOpenHalf: (pizzaId?: number) => void;
};

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduce(media.matches);
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  return reduce;
}

function measureRunway() {
  const height = window.innerHeight;
  const scene = Math.round(height * (window.innerWidth < MOBILE_MAX ? 0.78 : 1));
  return scene * STAGE_COUNT + height;
}

export function Scrollytelling({ onOpenHalf }: ScrollytellingProps) {
  const reduce = usePrefersReducedMotion();
  if (reduce) return <StaticFilm onOpenHalf={onOpenHalf} />;
  return <ScrollFilm onOpenHalf={onOpenHalf} />;
}

function ScrollFilm({ onOpenHalf }: ScrollytellingProps) {
  const pizzas = useMemo(() => scrollPizzas(), []);
  const sectionRef = useRef<HTMLElement>(null);
  const slots = useRef<Array<HTMLDivElement | null>>([]);
  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const [runway, setRunway] = useState(0);

  useEffect(() => {
    let pending = pizzas.length;
    if (pending === 0) return;
    let cancelled = false;
    const finish = () => {
      pending -= 1;
      if (!cancelled && pending <= 0) setReady(true);
    };
    const images = pizzas.map((pizza) => {
      const img = new Image();
      img.onload = finish;
      img.onerror = finish;
      img.src = publicAsset(pizza.image ?? "");
      return img;
    });
    return () => {
      cancelled = true;
      for (const img of images) {
        img.onload = null;
        img.onerror = null;
      }
    };
  }, [pizzas]);

  useEffect(() => {
    const apply = () => setRunway(measureRunway());
    apply();
    let width = window.innerWidth;
    let height = window.innerHeight;
    const onResize = () => {
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      const widthChanged = Math.abs(nextWidth - width) >= 48;
      const heightChanged = Math.abs(nextHeight - height) >= 160;
      if (!widthChanged && !heightChanged) return;
      width = nextWidth;
      height = nextHeight;
      apply();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!runway || pizzas.length === 0) return;
    const section = sectionRef.current;
    if (!section) return;
    const count = pizzas.length;
    const target = { progress: 0 };
    const smooth = { progress: 0 };
    let lastIndex = -1;
    const ease = window.innerWidth < MOBILE_MAX ? 0.28 : 0.16;

    const paint = (progress: number) => {
      const scaled = Math.min(progress, 0.999999) * count;
      const stage = Math.max(0, Math.min(count - 1, Math.floor(scaled)));
      const local = scaled - stage;
      const fade = stage === 0 ? 1 : Math.min(1, local / 0.38);

      slots.current.forEach((slot, slotIndex) => {
        if (!slot) return;
        if (slotIndex === stage) {
          gsap.set(slot, {
            autoAlpha: fade,
            scale: 0.92 + 0.08 * fade,
            rotation: (slotIndex % 2 === 0 ? -6 : 6) * (1 - fade),
            zIndex: 2,
          });
          return;
        }
        if (slotIndex === stage - 1) {
          gsap.set(slot, {
            autoAlpha: 1 - fade,
            scale: 1 + 0.06 * fade,
            rotation: (slotIndex % 2 === 0 ? 5 : -5) * fade,
            zIndex: 1,
          });
          return;
        }
        gsap.set(slot, { autoAlpha: 0, scale: 0.92, rotation: 0, zIndex: 0 });
      });

      if (stage !== lastIndex) {
        lastIndex = stage;
        setIndex(stage);
      }
    };

    let trigger: ScrollTrigger | undefined;
    const context = gsap.context(() => {
      trigger = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          target.progress = self.progress;
        },
      });
    }, section);
    target.progress = trigger?.progress ?? 0;
    smooth.progress = target.progress;

    const tick = () => {
      const delta = target.progress - smooth.progress;
      smooth.progress += Math.abs(delta) < 0.0008 ? delta : delta * ease;
      paint(smooth.progress);
    };

    gsap.ticker.add(tick);
    paint(smooth.progress);

    return () => {
      gsap.ticker.remove(tick);
      context.revert();
    };
  }, [pizzas.length, runway]);

  const current = pizzas[index] ?? pizzas[0];

  return (
    <section
      id="film"
      ref={sectionRef}
      className="relative bg-ink"
      style={{ height: runway ? `${runway}px` : "100vh" }}
      aria-label="Recorrido de la carta"
    >
      <div className="sticky top-0 h-[100vh] w-screen max-w-full overflow-hidden bg-ink">
        <div className="absolute inset-0">
          {pizzas.map((pizza, pizzaIndex) => (
            <div
              key={pizza.id}
              ref={(node) => {
                slots.current[pizzaIndex] = node;
              }}
              className="absolute inset-0 flex items-center justify-center will-change-transform"
              style={{ opacity: pizzaIndex === 0 ? 1 : 0 }}
            >
              <img
                src={publicAsset(pizza.image ?? "")}
                alt={pizza.name}
                className="h-[100vh] w-[100vw] max-w-none origin-center translate-y-[7%] scale-[1.58] object-contain object-center md:translate-y-0 md:scale-[1.16]"
                draggable={false}
              />
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-ink via-ink/55 to-transparent md:hidden" />
        <div className="pointer-events-none absolute bottom-0 left-0 hidden h-[62%] w-[min(42rem,46%)] bg-gradient-to-tr from-ink via-ink/45 to-transparent md:block" />
        {current ? (
          <div className="absolute inset-x-3 bottom-[max(0.85rem,env(safe-area-inset-bottom))] z-10 md:inset-x-auto md:bottom-8 md:left-8 md:w-[min(26rem,36vw)]">
            <PizzaCard pizza={current} index={index} total={pizzas.length} onOpenHalf={onOpenHalf} />
          </div>
        ) : null}
        {!ready ? (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-ink">
            <img src={publicAsset("logo.png")} alt="" className="h-24 w-24 rounded-full object-cover" />
            <p className="mt-6 font-serif text-5xl text-cream">{BRASATO_INFO.brandName}</p>
            <p className="mt-4 text-[0.68rem] tracking-[0.28em] text-cream/60 uppercase">Encendiendo el horno</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function StaticFilm({ onOpenHalf }: ScrollytellingProps) {
  const pizzas = scrollPizzas();

  return (
    <section id="film" className="bg-ink" aria-label="Recorrido de la carta">
      <div className="mx-auto w-[min(1120px,calc(100%-2rem))] py-16">
        <p className="text-[0.72rem] tracking-[0.22em] text-accent uppercase">
          {BRASATO_INFO.handle} · {BRASATO_INFO.city}
        </p>
        <h2 className="mt-3 font-serif text-5xl text-cream">{BRASATO_INFO.brandName}</h2>
        <div className="mt-10 grid gap-10">
          {pizzas.map((pizza) => (
            <article key={pizza.id} className="grid items-center gap-6 border-t border-cream/15 pt-8 md:grid-cols-[1fr_1fr]">
              <img
                src={publicAsset(pizza.image ?? "")}
                alt={pizza.name}
                className="mx-auto max-h-[420px] w-full object-contain"
              />
              <div>
                <p className="text-[0.72rem] tracking-[0.18em] text-accent uppercase">{formatPizzaId(pizza.id)}</p>
                <h3 className="mt-2 font-serif text-3xl">{pizza.name}</h3>
                <p className="mt-2 text-cream/70">{pizza.ingredients}</p>
                <p className="mt-3 font-serif text-3xl">{formatARS(pizza.price)}</p>
                <PizzaActions pizza={pizza} onOpenHalf={onOpenHalf} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function PizzaCard({
  pizza,
  index,
  total,
  onOpenHalf,
}: {
  pizza: PizzaItem;
  index: number;
  total: number;
  onOpenHalf: (pizzaId?: number) => void;
}) {
  return (
    <article
      key={pizza.id}
      className="rise pointer-events-auto rounded-2xl border border-cream/15 bg-ink/55 p-3.5 shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-xl md:rounded-3xl md:bg-ink/45 md:p-6"
    >
      <span className="mb-2 block h-px w-8 bg-accent md:mb-3 md:w-10" />
      <p className="text-[0.68rem] tracking-[0.18em] text-cream/70 uppercase">
        {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        <span className="text-accent"> · {formatPizzaId(pizza.id)}</span>
      </p>
      <h2 className="mt-1 font-serif text-[1.35rem] leading-[1.08] font-medium md:mt-2 md:text-[clamp(1.7rem,2.4vw,2.4rem)] md:leading-tight">
        {pizza.name}
      </h2>
      <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-cream/75 md:mt-2 md:line-clamp-3 md:text-[0.95rem]">
        {pizza.ingredients}
      </p>
      <p className="mt-2 font-serif text-2xl md:text-[1.85rem]">{formatARS(pizza.price)}</p>
      <PizzaActions pizza={pizza} onOpenHalf={onOpenHalf} />
    </article>
  );
}

function PizzaActions({ pizza, onOpenHalf }: { pizza: PizzaItem; onOpenHalf: (pizzaId?: number) => void }) {
  const { addPizza } = useCart();

  return (
    <div className="mt-3 flex flex-wrap gap-2 md:mt-5 md:gap-3">
      <button
        type="button"
        className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 text-sm text-cream"
        onClick={() => addPizza(pizza)}
      >
        Sumar · {formatARS(pizza.price)}
      </button>
      <button
        type="button"
        className="inline-flex min-h-11 items-center justify-center rounded-full border border-cream/30 px-5 text-sm"
        onClick={() => onOpenHalf(pizza.id)}
      >
        Mitad y mitad
      </button>
    </div>
  );
}
