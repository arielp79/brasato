import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scrollPizzas, type PizzaItem } from "../data/menu";
import { useCart } from "../context/CartContext";
import { formatARS, formatCarouselNumber } from "../lib/format";
import { publicAsset } from "../lib/frames";
import { MenuListModal } from "./MenuListModal";

gsap.registerPlugin(ScrollTrigger);

const PIZZAS = scrollPizzas();
const START_CENTER = 0;

type MenuSectionProps = {
  onOpenHalf: (pizzaId?: number) => void;
};

type Pose = {
  x: number;
  y: number;
  scale: number;
  blur: number;
  opacity: number;
  z: number;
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

function orbitMetrics(mobile: boolean, width: number, height: number) {
  return {
    radius: mobile ? Math.min(width * 0.62, height * 0.34) : Math.min(width * 0.3, height * 0.5),
    step: mobile ? 0.78 : 0.66,
  };
}

function orbitOffset(delta: number, mobile: boolean, width: number, height: number) {
  const { radius, step } = orbitMetrics(mobile, width, height);
  const angle = delta * step;
  return {
    x: Math.sin(angle) * radius,
    y: -(1 - Math.cos(angle)) * radius,
  };
}

function poseFor(delta: number, mobile: boolean, width = window.innerWidth, height = window.innerHeight): Pose {
  const distance = Math.abs(delta);
  const offset = orbitOffset(delta, mobile, width, height);
  const scale = Math.max(0.12, 1 - Math.min(distance, 1.6) * 0.82);
  const blur = Math.min(distance, 1.6) * 5;
  const opacity = distance > 1.35 ? Math.max(0, (1.72 - distance) * 0.45) : Math.max(0.42, 1 - distance * 0.32);

  return {
    x: offset.x,
    y: offset.y,
    scale: distance < 0.02 ? 1 : scale,
    blur: distance < 0.04 ? 0 : blur,
    opacity: distance < 0.02 ? 1 : opacity,
    z: Math.round(30 - distance * 12),
  };
}

function copyVisibility(distance: number) {
  if (distance >= 0.36) return { opacity: 0, y: 16 };
  if (distance <= 0.1) return { opacity: 1, y: 0 };
  const amount = (0.36 - distance) / 0.26;
  return { opacity: amount, y: (1 - amount) * 14 };
}

function applyOrbit(pizzas: HTMLElement[], copies: HTMLElement[], progress: number) {
  const mobile = window.innerWidth < 768;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const center = START_CENTER + progress * (PIZZAS.length - 1);

  pizzas.forEach((node, index) => {
    const delta = index - center;
    const pose = poseFor(delta, mobile, width, height);
    node.style.opacity = String(pose.opacity);
    node.style.zIndex = String(pose.z);
    node.style.filter = pose.blur > 0.12 ? `blur(${pose.blur.toFixed(2)}px)` : "none";
    node.style.transform = `translate3d(calc(-50% + ${pose.x}px), calc(-50% + ${pose.y}px), 0) scale(${pose.scale.toFixed(3)})`;
  });

  copies.forEach((node, index) => {
    const visibility = copyVisibility(Math.abs(index - center));
    node.style.opacity = String(visibility.opacity);
    node.style.transform = `translate3d(0, ${visibility.y}px, 0)`;
    node.style.pointerEvents = visibility.opacity > 0.82 ? "auto" : "none";
    node.setAttribute("aria-hidden", visibility.opacity > 0.82 ? "false" : "true");
  });
}

function curvePoint(delta: number, mobile: boolean, width: number, height: number) {
  const offset = orbitOffset(delta, mobile, width, height);
  return {
    x: width / 2 + offset.x,
    y: height * 0.46 + offset.y,
  };
}

function curveSamples(width: number, height: number) {
  const mobile = width < 768;
  const inset = mobile ? 36 : 88;
  const { radius, step } = orbitMetrics(mobile, width, height);
  const maxX = Math.max(40, width / 2 - inset);
  const angleMax = Math.asin(Math.min(0.98, maxX / radius));
  const deltaMax = Math.max(0.95, Math.min(1.7, angleMax / step));
  const samples = 72;
  const points = Array.from({ length: samples + 1 }, (_, index) => {
    const delta = -deltaMax + (index / samples) * deltaMax * 2;
    return curvePoint(delta, mobile, width, height);
  });
  return { points };
}

function hairlineCurvePath(width: number, height: number) {
  const { points } = curveSamples(width, height);
  const commands = [`M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`];
  for (let index = 1; index < points.length; index += 1) {
    commands.push(`L ${points[index].x.toFixed(2)} ${points[index].y.toFixed(2)}`);
  }
  return commands.join(" ");
}

function drawOrbitCurve(path: SVGPathElement | null, gradient: SVGLinearGradientElement | null) {
  if (!path) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  path.setAttribute("d", hairlineCurvePath(width, height));
  if (!gradient) return;
  const { points } = curveSamples(width, height);
  const start = points[0];
  const end = points[points.length - 1];
  gradient.setAttribute("x1", String(start.x));
  gradient.setAttribute("y1", String(start.y));
  gradient.setAttribute("x2", String(end.x));
  gradient.setAttribute("y2", String(end.y));
}

function cutCurveBehindPizzas(svg: SVGSVGElement | null, pizzas: HTMLElement[], cuts: SVGEllipseElement[]) {
  if (!svg) return;
  const stage = svg.getBoundingClientRect();

  pizzas.forEach((pizza, index) => {
    const cut = cuts[index];
    if (!cut) return;
    const opacity = Number(pizza.style.opacity || "0");
    if (opacity < 0.04) {
      cut.setAttribute("rx", "0");
      cut.setAttribute("ry", "0");
      return;
    }

    const rect = pizza.getBoundingClientRect();
    const blur = Number.parseFloat(pizza.style.filter.replace(/[^\d.]/g, "")) || 0;
    const pad = 8 + blur;
    cut.setAttribute("cx", String(rect.left + rect.width / 2 - stage.left));
    cut.setAttribute("cy", String(rect.top + rect.height / 2 - stage.top));
    cut.setAttribute("rx", String(rect.width * 0.355 + pad));
    cut.setAttribute("ry", String(rect.height * 0.335 + pad));
  });
}

function scrollToPizza(trigger: ScrollTrigger, index: number) {
  const last = Math.max(1, PIZZAS.length - 1);
  const progress = Math.min(1, Math.max(0, index / last));
  const top = trigger.start + (trigger.end - trigger.start) * progress;
  window.scrollTo({ top, behavior: "smooth" });
}

export function MenuSection({ onOpenHalf }: MenuSectionProps) {
  const reduce = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const curveRef = useRef<SVGPathElement>(null);
  const gradientRef = useRef<SVGLinearGradientElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);
  const [listOpen, setListOpen] = useState(false);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || reduce) return;

    const pizzas = [...stage.querySelectorAll<HTMLElement>("[data-orbit-pizza]")];
    const copies = [...stage.querySelectorAll<HTMLElement>("[data-orbit-copy]")];
    const cuts = [...stage.querySelectorAll<SVGEllipseElement>("[data-orbit-cut]")];

    const paint = (progress: number) => {
      applyOrbit(pizzas, copies, progress);
      drawOrbitCurve(curveRef.current, gradientRef.current);
      cutCurveBehindPizzas(svgRef.current, pizzas, cuts);
      setActive(Math.round(progress * (PIZZAS.length - 1)));
    };
    paint(0);

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: () => `+=${Math.round(window.innerHeight * (window.innerWidth < 768 ? 6.4 : 7.2))}`,
      pin: true,
      scrub: 1,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => paint(self.progress),
      onRefresh: (self) => paint(self.progress),
    });
    triggerRef.current = trigger;

    const refresh = () => ScrollTrigger.refresh();
    const recut = () => cutCurveBehindPizzas(svgRef.current, pizzas, cuts);
    const observer = new ResizeObserver(refresh);
    const film = document.getElementById("film");
    if (film) observer.observe(film);
    window.addEventListener("resize", refresh);
    window.addEventListener("load", refresh);
    pizzas.forEach((pizza) => pizza.addEventListener("load", recut));
    const frame = requestAnimationFrame(refresh);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", refresh);
      window.removeEventListener("load", refresh);
      pizzas.forEach((pizza) => pizza.removeEventListener("load", recut));
      trigger.kill();
      triggerRef.current = null;
    };
  }, [reduce]);

  const goTo = (index: number) => {
    const next = Math.min(PIZZAS.length - 1, Math.max(0, index));
    setActive(next);
    if (triggerRef.current) scrollToPizza(triggerRef.current, next);
  };

  const list = (
    <MenuListModal
      open={listOpen}
      onClose={() => setListOpen(false)}
      onOpenHalf={(pizzaId) => {
        setListOpen(false);
        onOpenHalf(pizzaId);
      }}
    />
  );

  if (reduce) {
    return (
      <section id="carta" className="relative z-[3] bg-logo px-5 py-24 text-cream">
        <div className="mx-auto flex w-[min(1120px,100%)] flex-col gap-16">
          <Header onOpenList={() => setListOpen(true)} />
          {PIZZAS.map((item, index) => (
            <PizzaDetails key={item.id} pizza={item} index={index} onOpenHalf={onOpenHalf} />
          ))}
        </div>
        {list}
      </section>
    );
  }

  return (
    <section id="carta" ref={sectionRef} className="relative z-[3] h-dvh overflow-hidden bg-logo text-cream">
      <div ref={stageRef} className="relative h-dvh w-full overflow-hidden bg-logo">
        <div className="relative z-10 px-5 pt-8 sm:pt-10">
          <Header onOpenList={() => setListOpen(true)} />
        </div>

        <svg ref={svgRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="orbit-curve-fade" ref={gradientRef} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0B0B0C" stopOpacity="0" />
              <stop offset="22%" stopColor="#0B0B0C" stopOpacity="0.28" />
              <stop offset="50%" stopColor="#0B0B0C" stopOpacity="0.42" />
              <stop offset="78%" stopColor="#0B0B0C" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0B0B0C" stopOpacity="0" />
            </linearGradient>
            <mask id="orbit-curve-mask" maskUnits="userSpaceOnUse">
              <rect width="100%" height="100%" fill="#fff" />
              {PIZZAS.map((pizza) => (
                <ellipse key={pizza.id} data-orbit-cut fill="#000" />
              ))}
            </mask>
          </defs>
          <path
            ref={curveRef}
            fill="none"
            stroke="url(#orbit-curve-fade)"
            strokeWidth="1.15"
            strokeLinecap="round"
            mask="url(#orbit-curve-mask)"
          />
        </svg>

        <div className="absolute inset-0 z-[1]">
          {PIZZAS.map((item) => (
            <img
              key={item.id}
              data-orbit-pizza
              src={publicAsset(item.image ?? "")}
              alt={item.name}
              className="pointer-events-none absolute top-[46%] left-1/2 w-[min(63vw,540px)] max-w-none will-change-[transform,filter] [mask-image:radial-gradient(ellipse_64%_56%_at_50%_50%,#000_74%,transparent_86%)]"
            />
          ))}
        </div>

        <button
          type="button"
          className="absolute top-1/2 left-3 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-cream/30 bg-black/20 text-2xl text-cream disabled:opacity-30 sm:left-6"
          onClick={() => goTo(active - 1)}
          disabled={active <= 0}
          aria-label="Pizza anterior"
        >
          ‹
        </button>
        <button
          type="button"
          className="absolute top-1/2 right-3 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-cream/30 bg-black/20 text-2xl text-cream disabled:opacity-30 sm:right-6"
          onClick={() => goTo(active + 1)}
          disabled={active >= PIZZAS.length - 1}
          aria-label="Pizza siguiente"
        >
          ›
        </button>

        <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-20 sm:pb-16">
          <div className="relative mx-auto min-h-[15.5rem] w-[min(720px,100%)]">
            {PIZZAS.map((pizza, index) => (
              <div key={pizza.id} data-orbit-copy className="absolute inset-x-0 bottom-8 will-change-[transform,opacity]">
                <PizzaDetails pizza={pizza} index={index} onOpenHalf={onOpenHalf} compact />
              </div>
            ))}
          </div>
          <div className="absolute inset-x-0 bottom-5 flex justify-center gap-2 pr-28 sm:bottom-6 sm:pr-0" role="tablist" aria-label="Pizzas de la carta">
            {PIZZAS.map((pizza, index) => (
              <button
                key={pizza.id}
                type="button"
                role="tab"
                aria-selected={index === active}
                aria-label={`${formatCarouselNumber(index)} ${pizza.name}`}
                className={`h-2 rounded-full transition-[width,background-color] ${index === active ? "w-6 bg-cream" : "w-2 bg-cream/35"}`}
                onClick={() => goTo(index)}
              />
            ))}
          </div>
        </div>
      </div>
      {list}
    </section>
  );
}

function Header({ onOpenList }: { onOpenList: () => void }) {
  return (
    <div className="mx-auto flex w-[min(1120px,100%)] items-end justify-between gap-4">
      <div>
        <p className="text-[0.72rem] tracking-[0.22em] text-cream/80 uppercase">Carta completa</p>
        <h2 className="mt-2 font-serif text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.9] font-medium">La carta</h2>
      </div>
      <button
        type="button"
        className="mb-1 shrink-0 rounded-full border border-cream/35 px-4 py-2 text-sm text-cream"
        onClick={onOpenList}
      >
        Ver lista completa
      </button>
    </div>
  );
}

function PizzaDetails({
  pizza,
  index,
  onOpenHalf,
  compact = false,
}: {
  pizza: PizzaItem;
  index: number;
  onOpenHalf: (pizzaId?: number) => void;
  compact?: boolean;
}) {
  const { addPizza } = useCart();

  return (
    <div className={`mx-auto w-[min(720px,100%)] ${compact ? "pt-4 text-center" : ""}`}>
      {compact ? null : (
        <img
          src={publicAsset(pizza.image ?? "")}
          alt={pizza.name}
          className="mx-auto mb-6 w-[min(75%,420px)] [mask-image:radial-gradient(ellipse_64%_56%_at_50%_50%,#000_74%,transparent_86%)]"
        />
      )}
      <p className={`${compact ? "mt-2" : "mt-1"} text-[0.68rem] tracking-[0.28em] text-cream/80 uppercase`}>
        {formatCarouselNumber(index)}
      </p>
      <h3 className="mt-2 font-serif text-[clamp(1.6rem,3vw,2.4rem)] leading-tight font-medium">{pizza.name}</h3>
      <p className="mt-2 text-cream/85">{pizza.ingredients}</p>
      <strong className="mt-3 block font-serif text-3xl font-medium">{formatARS(pizza.price)}</strong>
      <div className={`mt-4 flex flex-wrap gap-3 ${compact ? "justify-center" : ""}`}>
        <button type="button" className="rounded-full bg-cream px-5 py-2.5 text-sm text-ink" onClick={() => addPizza(pizza)}>
          Sumar
        </button>
        <button
          type="button"
          className="rounded-full border border-cream/40 px-5 py-2.5 text-sm text-cream"
          onClick={() => onOpenHalf(pizza.id)}
        >
          Mitad y mitad
        </button>
      </div>
    </div>
  );
}
