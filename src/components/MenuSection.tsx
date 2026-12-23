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
const FONDO_W = 2688;
const FONDO_H = 1512;
const FONDO_RED = "#C20E01";
const RING = { cx: 0.4911, cy: 0.5164, rx: 0.3075, ry: 0.2915 };
const SIDE_SCALE = 0.4;

type MenuSectionProps = {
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

function fondoRect(width = window.innerWidth, height = window.innerHeight) {
  const mobile = width < 768;
  const short = height < 860;
  const mobileLayout = mobile ? mobileStageLayout(width, height, currentCopyHeight()) : null;
  const scale = mobile
    ? Math.min(width * 0.98, (mobileLayout?.pizzaW ?? width) * 1.04) / (FONDO_W * RING.rx * 2)
    : Math.min(width / FONDO_W, height / FONDO_H) * (short ? 0.9 : 0.96);
  const drawW = FONDO_W * scale;
  const drawH = FONDO_H * scale;
  const left = (width - drawW) / 2;
  const ringCy = drawH * RING.cy;
  const top = mobile
    ? (mobileLayout?.pizzaCy ?? height * 0.3) - ringCy
    : short
      ? height * 0.46 - ringCy
      : (height - drawH) / 2 - height * 0.08;
  return { scale, drawW, drawH, left, top };
}

function stageMetrics(width = window.innerWidth, height = window.innerHeight) {
  const fondo = fondoRect(width, height);

  return {
    width,
    height,
    cx: fondo.left + fondo.drawW * RING.cx,
    cy: fondo.top + fondo.drawH * RING.cy,
    rx: fondo.drawW * RING.rx,
    ry: fondo.drawH * RING.ry,
  };
}

function layoutFondo(image: HTMLImageElement | null) {
  if (!image) return;
  const fondo = fondoRect();
  image.style.width = `${fondo.drawW}px`;
  image.style.height = `${fondo.drawH}px`;
  image.style.left = `${fondo.left}px`;
  image.style.top = `${fondo.top}px`;
}

function layoutCopy(copy: HTMLElement | null) {
  if (!copy) return;
  const metrics = stageMetrics();
  const visible =
    [...copy.querySelectorAll<HTMLElement>("[data-orbit-copy]")].find((node) => node.getAttribute("aria-hidden") === "false") ??
    copy.querySelector<HTMLElement>("[data-orbit-copy]");
  if (visible) copy.style.height = `${visible.offsetHeight}px`;
  copy.style.left = `${metrics.width < 768 ? metrics.width / 2 : metrics.cx}px`;
  if (metrics.width < 768) {
    const layout = mobileStageLayout(metrics.width, metrics.height, visible?.offsetHeight ?? 180);
    copy.style.top = `${layout.copyTop}px`;
    return;
  }
  copy.style.top = `${metrics.cy - 24}px`;
}

function currentCopyHeight() {
  const visible =
    document.querySelector<HTMLElement>('#carta [data-orbit-copy][aria-hidden="false"]') ??
    document.querySelector<HTMLElement>("#carta [data-orbit-copy]");
  return visible?.offsetHeight || 180;
}

function mobileStageLayout(width: number, height: number, copyHeight = currentCopyHeight()) {
  const header = 92;
  const bottomSafe = 16;
  const pizzaW = Math.min(width * 0.94, 372);
  const pizzaH = pizzaW * (1530 / 2720);
  const gapPizzaCopy = 10;
  const gapCopyDots = 12;
  const dots = 18;
  const block = pizzaH + gapPizzaCopy + copyHeight + gapCopyDots + dots;
  const top = header + Math.max(4, (height - header - bottomSafe - block) / 2);
  return {
    pizzaW,
    pizzaH,
    pizzaCy: top + pizzaH / 2,
    pizzaBottom: top + pizzaH,
    copyTop: top + pizzaH + gapPizzaCopy,
    dotsTop: top + pizzaH + gapPizzaCopy + copyHeight + gapCopyDots,
  };
}

function slotPoint(delta: number, metrics = stageMetrics()) {
  const shortDesktop = metrics.width >= 768 && metrics.height < 860;
  const topAngle = ((shortDesktop ? 116 : 128) * Math.PI) / 180;
  const theta = delta * topAngle;
  if (metrics.width < 768) {
    const layout = mobileStageLayout(metrics.width, metrics.height);
    return {
      x: metrics.width / 2 + delta * metrics.width * 0.18,
      y: layout.pizzaCy,
    };
  }
  return {
    x: metrics.cx + metrics.rx * Math.sin(theta),
    y: metrics.cy + metrics.ry * Math.cos(theta),
  };
}

function poseFor(delta: number) {
  const distance = Math.abs(delta);
  const point = slotPoint(delta);
  const metrics = stageMetrics();
  const near = Math.max(0, 1 - distance);
  const scale = SIDE_SCALE + near * (1 - SIDE_SCALE);
  const blur = distance < 0.04 ? 0 : Math.min(distance, 1.4) * 1.1;
  const opacity = distance > 1.45 ? 0 : distance > 1.05 ? Math.max(0, (1.45 - distance) / 0.4) * 0.94 : 0.94 + near * 0.06;
  const mobile = metrics.width < 768;

  if (mobile) {
    return {
      x: point.x - metrics.width / 2,
      y: point.y - metrics.height / 2,
      scale: 1,
      blur: 0,
      opacity: distance < 0.5 ? 1 : 0,
      z: distance < 0.5 ? 30 : 10,
    };
  }

  return {
    x: point.x - metrics.width / 2,
    y: point.y - metrics.height / 2,
    scale: distance < 0.02 ? 1 : scale,
    blur,
    opacity: distance < 0.02 ? 1 : opacity,
    z: Math.round(10 + near * 20),
  };
}

function copyVisibility(distance: number, mobile = false) {
  if (mobile) return { opacity: distance < 0.5 ? 1 : 0, y: 0 };
  if (distance >= 0.36) return { opacity: 0, y: 16 };
  if (distance <= 0.1) return { opacity: 1, y: 0 };
  const amount = (0.36 - distance) / 0.26;
  return { opacity: amount, y: (1 - amount) * 14 };
}

function wrappedDelta(index: number, center: number) {
  const count = PIZZAS.length;
  let delta = index - center;
  while (delta > count / 2) delta -= count;
  while (delta < -count / 2) delta += count;
  return delta;
}

function imageReady(node: HTMLElement) {
  const image = node as HTMLImageElement;
  return image.complete && image.naturalWidth > 0;
}

function visiblePizzaIndex(pizzas: HTMLElement[], active: number) {
  if (pizzas[active] && imageReady(pizzas[active])) return active;
  let best = active;
  let bestDist = Number.POSITIVE_INFINITY;
  pizzas.forEach((node, index) => {
    if (!imageReady(node)) return;
    const dist = Math.abs(index - active);
    if (dist < bestDist) {
      best = index;
      bestDist = dist;
    }
  });
  return best;
}

function applyOrbit(pizzas: HTMLElement[], copies: HTMLElement[], progress: number) {
  const center = START_CENTER + progress * (PIZZAS.length - 1);
  const mobile = window.innerWidth < 768;
  const active = Math.round(center);
  const shown = mobile ? visiblePizzaIndex(pizzas, active) : active;
  pizzas.forEach((node, index) => {
    const pose = poseFor(mobile && index === shown ? 0 : wrappedDelta(index, center));
    node.style.opacity = String(mobile ? (index === shown ? 1 : 0) : pose.opacity);
    node.style.zIndex = String(pose.z);
    node.style.filter = pose.blur > 0.12 ? `blur(${pose.blur.toFixed(2)}px)` : "none";
    node.style.transform = `translate3d(calc(-50% + ${pose.x}px), calc(-50% + ${pose.y}px), 0) scale(${pose.scale.toFixed(3)})`;
  });

  copies.forEach((node, index) => {
    const visibility = copyVisibility(Math.abs(index - center), mobile);
    const opacity = mobile ? (index === shown ? 1 : 0) : visibility.opacity;
    node.style.opacity = String(opacity);
    node.style.transform = `translate3d(0, ${visibility.y}px, 0)`;
    node.style.pointerEvents = opacity > 0.82 ? "auto" : "none";
    node.setAttribute("aria-hidden", opacity > 0.82 ? "false" : "true");
  });
}

function layoutMobileChrome(dots: HTMLElement | null, stage: HTMLElement | null) {
  const chrome = dots?.parentElement ?? null;
  if (!stage || window.innerWidth >= 768) {
    if (chrome) {
      chrome.style.top = "";
      chrome.style.bottom = "";
      chrome.style.paddingBottom = "";
    }
    if (dots) {
      dots.style.top = "";
      dots.style.bottom = "";
    }
    stage?.querySelectorAll<HTMLElement>("[data-orbit-arrow]").forEach((arrow) => {
      arrow.style.top = "";
    });
    return;
  }
  const layout = mobileStageLayout(window.innerWidth, window.innerHeight);
  if (chrome) {
    chrome.style.top = `${layout.dotsTop}px`;
    chrome.style.bottom = "auto";
    chrome.style.paddingBottom = "0px";
  }
  if (dots) {
    dots.style.top = "0px";
    dots.style.bottom = "auto";
  }
  stage.querySelectorAll<HTMLElement>("[data-orbit-arrow]").forEach((arrow) => {
    arrow.style.top = `${layout.pizzaCy}px`;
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
  const fondoRef = useRef<HTMLImageElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const dotsRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  useEffect(() => {
    PIZZAS.forEach((pizza) => {
      const image = new Image();
      image.src = publicAsset(pizza.image ?? "");
      void image.decode?.().catch(() => undefined);
    });
  }, []);
  const [active, setActive] = useState(0);
  const [listOpen, setListOpen] = useState(false);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || reduce) return;

    const pizzas = [...stage.querySelectorAll<HTMLElement>("[data-orbit-pizza]")];
    const copies = [...stage.querySelectorAll<HTMLElement>("[data-orbit-copy]")];

    const paint = (progress: number) => {
      applyOrbit(pizzas, copies, progress);
      layoutCopy(copyRef.current);
      layoutFondo(fondoRef.current);
      layoutMobileChrome(dotsRef.current, stageRef.current);
      setActive(Math.round(progress * (PIZZAS.length - 1)));
      section.scrollLeft = 0;
      stage.scrollLeft = 0;
    };
    paint(0);

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: () => `+=${Math.round(window.innerHeight * (window.innerWidth < 768 ? 6.4 : 7.2))}`,
      pin: true,
      scrub: window.innerWidth < 768 ? 0.28 : 1,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => paint(self.progress),
      onRefresh: (self) => paint(self.progress),
    });
    triggerRef.current = trigger;

    const refresh = () => ScrollTrigger.refresh();
    const observer = new ResizeObserver(refresh);
    const film = document.getElementById("film");
    if (film) observer.observe(film);
    window.addEventListener("resize", refresh);
    window.addEventListener("load", refresh);
    const frame = requestAnimationFrame(refresh);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", refresh);
      window.removeEventListener("load", refresh);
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
      <section id="carta" className="relative z-[3] px-5 py-24 text-cream" style={{ background: FONDO_RED }}>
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
    <section id="carta" ref={sectionRef} className="relative z-[3] h-dvh overflow-clip text-cream" style={{ background: FONDO_RED }}>
      <div ref={stageRef} className="relative h-dvh w-full overflow-clip" style={{ background: FONDO_RED }}>
        <img
          ref={fondoRef}
          src={publicAsset("fondo2.jpeg")}
          alt=""
          className="pointer-events-none absolute max-w-none [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent),linear-gradient(to_bottom,transparent,black_8%,black_92%,transparent)] [mask-composite:intersect]"
        />

        <div className="relative z-10 px-5 pt-3 md:pt-10">
          <Header onOpenList={() => setListOpen(true)} />
        </div>

        <div className="absolute inset-0 z-[1]">
          {PIZZAS.map((item) => (
            <img
              key={item.id}
              data-orbit-pizza
              src={publicAsset(item.image ?? "")}
              alt={item.name}
              loading="eager"
              decoding="async"
              className="pointer-events-none absolute top-1/2 left-1/2 w-[min(94vw,372px)] max-w-none will-change-[transform,filter] [mask-image:radial-gradient(ellipse_64%_56%_at_50%_50%,#000_74%,transparent_86%)] md:w-[min(50vw,960px)]"
            />
          ))}
        </div>

        <button
          type="button"
          data-orbit-arrow
          className="absolute top-[30%] left-2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-cream/30 bg-black/20 text-2xl text-cream disabled:opacity-30 md:top-1/2 md:left-6"
          onClick={() => goTo(active - 1)}
          disabled={active <= 0}
          aria-label="Pizza anterior"
        >
          ‹
        </button>
        <button
          type="button"
          data-orbit-arrow
          className="absolute top-[30%] right-2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-cream/30 bg-black/20 text-2xl text-cream disabled:opacity-30 md:top-1/2 md:right-6"
          onClick={() => goTo(active + 1)}
          disabled={active >= PIZZAS.length - 1}
          aria-label="Pizza siguiente"
        >
          ›
        </button>

        <div
          ref={copyRef}
          className="pointer-events-none absolute z-10 w-[min(340px,88vw)] -translate-x-1/2 translate-y-0 md:w-[min(420px,72vw)] md:-translate-y-1/2"
        >
          <div className="relative h-full w-full">
            {PIZZAS.map((pizza, index) => (
              <div key={pizza.id} data-orbit-copy className="pointer-events-auto absolute inset-x-0 top-0 will-change-[transform,opacity]">
                <PizzaDetails pizza={pizza} index={index} onOpenHalf={onOpenHalf} compact />
              </div>
            ))}
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-20 sm:pb-16">
          <div ref={dotsRef} className="absolute inset-x-0 bottom-[max(1.1rem,env(safe-area-inset-bottom))] flex justify-center gap-2 pr-16 md:bottom-6 md:pr-0" role="tablist" aria-label="Pizzas de la carta">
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
        <h2 className="mt-1 font-serif text-[clamp(2rem,8vw,2.6rem)] leading-[0.9] font-medium md:mt-2 md:text-[clamp(2.4rem,6vw,4.4rem)]">La carta</h2>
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
    <div className={`mx-auto w-[min(720px,100%)] ${compact ? "pt-0 text-center sm:pt-2" : ""}`}>
      {compact ? null : (
        <img
          src={publicAsset(pizza.image ?? "")}
          alt={pizza.name}
          className="mx-auto mb-6 w-[min(75%,420px)] [mask-image:radial-gradient(ellipse_64%_56%_at_50%_50%,#000_74%,transparent_86%)]"
        />
      )}
      <p className={`${compact ? "mt-1" : "mt-1"} text-[0.68rem] tracking-[0.28em] text-cream/80 uppercase`}>
        {formatCarouselNumber(index)}
      </p>
      <h3 className={`mt-1 font-serif leading-tight font-medium ${compact ? "text-[clamp(1.2rem,5vw,1.55rem)] md:text-[clamp(0.98rem,3.8vw,1.85rem)]" : "text-[clamp(1.35rem,2.6vw,2.1rem)]"}`}>{pizza.name}</h3>
      <p className={`mt-1 leading-snug text-cream/85 ${compact ? "text-sm md:text-base" : "text-sm sm:text-base"}`}>{pizza.ingredients}</p>
      <div className={compact ? "mt-3 flex flex-col items-center gap-2 md:mt-2 md:gap-2 md:[@media(max-height:860px)]:mt-1 md:[@media(max-height:860px)]:flex-row md:[@media(max-height:860px)]:justify-center md:[@media(max-height:860px)]:gap-3" : ""}>
        <strong className={`font-serif font-medium ${compact ? "text-2xl md:text-2xl md:[@media(max-height:860px)]:text-xl" : "mt-2 block text-2xl sm:text-3xl"}`}>{formatARS(pizza.price)}</strong>
        <div className={`flex gap-3 ${compact ? "justify-center" : "mt-3 flex-wrap"}`}>
          <button type="button" className={`shrink-0 whitespace-nowrap rounded-full bg-cream text-ink ${compact ? "px-4 py-2 text-sm md:px-5 md:py-2.5" : "px-5 py-2.5 text-sm"}`} onClick={() => addPizza(pizza)}>
            Sumar
          </button>
          <button
            type="button"
            className={`shrink-0 whitespace-nowrap rounded-full border border-cream/40 text-cream ${compact ? "px-4 py-2 text-sm md:px-5 md:py-2.5" : "px-5 py-2.5 text-sm"}`}
            onClick={() => onOpenHalf(pizza.id)}
          >
            Mitad y mitad
          </button>
        </div>
      </div>
    </div>
  );
}
