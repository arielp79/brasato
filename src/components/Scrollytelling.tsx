import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRASATO_INFO, PIZZAS_MENU, type PizzaItem } from "../data/menu";
import { useCart } from "../context/CartContext";
import { formatARS, formatPizzaId } from "../lib/format";
import { FrameCache, detectFrameCount, frameSrc, publicAsset } from "../lib/frames";

gsap.registerPlugin(ScrollTrigger);

type Chapter =
  | { id: string; kind: "intro" }
  | { id: string; kind: "masa" }
  | { id: string; kind: "pizza"; pizza: PizzaItem }
  | { id: string; kind: "half" };

type ScrollytellingProps = {
  onOpenHalf: (pizzaId?: number) => void;
};

function buildChapters(): Chapter[] {
  const featured = PIZZAS_MENU.filter((pizza) => pizza.featuredInScroll);
  return [
    { id: "intro", kind: "intro" },
    { id: "masa", kind: "masa" },
    ...featured.map((pizza) => ({ id: `pizza-${pizza.id}`, kind: "pizza" as const, pizza })),
    { id: "half", kind: "half" },
  ];
}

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

export function Scrollytelling({ onOpenHalf }: ScrollytellingProps) {
  const reduce = usePrefersReducedMotion();
  if (reduce) return <StaticFilm onOpenHalf={onOpenHalf} />;
  return <ScrollFilm onOpenHalf={onOpenHalf} />;
}

function ScrollFilm({ onOpenHalf }: ScrollytellingProps) {
  const chapters = useMemo(() => buildChapters(), []);
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const railRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [frameCount, setFrameCount] = useState(0);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [chapter, setChapter] = useState(0);
  const [runway, setRunway] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let value = 12;
    const timer = window.setInterval(() => {
      value = Math.min(value + 4, 46);
      if (barRef.current) barRef.current.style.width = `${value}%`;
    }, 160);

    detectFrameCount().then((count) => {
      if (cancelled) return;
      window.clearInterval(timer);
      if (barRef.current) barRef.current.style.width = "64%";
      if (count === 0) setFailed(true);
      else setFrameCount(count);
    });

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!frameCount) return;
    const apply = () => {
      const perFrame = window.innerWidth < 760 ? 12 : 18;
      setRunway(frameCount * perFrame + window.innerHeight);
    };
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [frameCount]);

  useEffect(() => {
    if (!frameCount || !runway) return;
    const section = sectionRef.current;
    const canvasNode = canvasRef.current;
    if (!section || !canvasNode) return;
    const canvas: HTMLCanvasElement = canvasNode;
    const cache = new FrameCache(frameCount);
    const target = { progress: 0 };
    const smooth = { progress: 0 };
    let lastChapter = -1;
    let revealed = false;

    const paint = (progress: number) => {
      const exact = progress * (frameCount - 1);
      const baseIndex = Math.max(0, Math.min(frameCount - 1, Math.floor(exact)));
      const nextIndex = Math.min(frameCount - 1, baseIndex + 1);
      const mix = exact - baseIndex;

      cache.touch(baseIndex, (index) => {
        const current = Math.round(smooth.progress * (frameCount - 1));
        if (Math.abs(index - current) <= 1) paint(smooth.progress);
      });

      const base = cache.get(baseIndex);
      const next = cache.get(nextIndex);
      const visible = base ?? next;
      if (!visible) return;

      renderFrames(canvas, visible, base && next && next !== base ? next : undefined, mix);
      if (!revealed) {
        revealed = true;
        setReady(true);
      }

      const nextChapter = Math.min(chapters.length - 1, Math.floor(Math.min(progress, 0.999999) * chapters.length));
      if (nextChapter !== lastChapter) {
        lastChapter = nextChapter;
        setChapter(nextChapter);
      }
      if (railRef.current) railRef.current.style.transform = `scaleY(${progress})`;
    };

    let trigger: ScrollTrigger | undefined;
    const context = gsap.context(() => {
      trigger = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          target.progress = self.progress;
        },
      });
    }, section);
    target.progress = trigger?.progress ?? 0;
    smooth.progress = target.progress;

    const tick = () => {
      const delta = target.progress - smooth.progress;
      smooth.progress += Math.abs(delta) < 0.0008 ? delta : delta * 0.12;
      paint(smooth.progress);
    };

    gsap.ticker.add(tick);
    paint(smooth.progress);
    const observer = new ResizeObserver(() => paint(smooth.progress));
    observer.observe(canvas);

    return () => {
      gsap.ticker.remove(tick);
      observer.disconnect();
      context.revert();
      cache.dispose();
    };
  }, [chapters.length, frameCount, runway]);

  const current = chapters[chapter] ?? chapters[0];

  return (
    <section
      id="film"
      ref={sectionRef}
      className="relative bg-ink"
      style={{ height: runway ? `${runway}px` : "100vh" }}
      aria-label="Recorrido de la carta"
    >
      <div className="sticky top-0 h-[100vh] overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-ink/80 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/85 to-transparent" />
        <div className="absolute top-1/2 right-5 hidden h-32 w-px -translate-y-1/2 bg-cream/20 md:block" aria-hidden="true">
          <span ref={railRef} className="block h-full w-full origin-top scale-y-0 bg-cream" />
        </div>
        {current ? (
          <ChapterCard chapter={current} index={chapter} total={chapters.length} onOpenHalf={onOpenHalf} />
        ) : null}
        {!ready ? (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-ink">
            <img src={publicAsset("logo.png")} alt="" className="h-24 w-24 rounded-full object-cover" />
            <p className="mt-6 font-serif text-5xl text-cream">{BRASATO_INFO.brandName}</p>
            <div className="mt-8 h-px w-44 overflow-hidden bg-cream/15">
              <span ref={barRef} className="block h-px w-[12%] bg-accent" />
            </div>
            <p className="mt-4 text-[0.68rem] tracking-[0.28em] text-cream/60 uppercase">
              {failed ? "No se encontraron los fotogramas" : "Encendiendo el horno"}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function renderFrames(canvas: HTMLCanvasElement, base: HTMLImageElement, next: HTMLImageElement | undefined, mix: number) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.globalAlpha = 1;
  context.fillStyle = "#0B0B0C";
  context.fillRect(0, 0, pixelWidth, pixelHeight);
  const lift = height < 760 ? pixelHeight * 0.08 : 0;
  drawCover(context, pixelWidth, pixelHeight, base, 1, lift);
  if (next && mix > 0.02) drawCover(context, pixelWidth, pixelHeight, next, mix, lift);
  context.globalAlpha = 1;
}

function drawCover(
  context: CanvasRenderingContext2D,
  pixelWidth: number,
  pixelHeight: number,
  img: HTMLImageElement,
  alpha: number,
  lift: number,
) {
  const crop = 0.085;
  const sourceX = img.naturalWidth * crop;
  const sourceY = img.naturalHeight * crop;
  const sourceWidth = img.naturalWidth * (1 - crop * 2);
  const sourceHeight = img.naturalHeight * (1 - crop * 2);
  const scale = Math.max(pixelWidth / sourceWidth, pixelHeight / sourceHeight);
  const destWidth = sourceWidth * scale;
  const destHeight = sourceHeight * scale;
  const destX = (pixelWidth - destWidth) / 2;
  const destY = (pixelHeight - destHeight) / 2 - lift;
  context.globalAlpha = alpha;
  context.drawImage(img, sourceX, sourceY, sourceWidth, sourceHeight, destX, destY, destWidth, destHeight);
}

function StaticFilm({ onOpenHalf }: ScrollytellingProps) {
  const featured = PIZZAS_MENU.filter((pizza) => pizza.featuredInScroll);

  return (
    <section id="film" className="bg-ink" aria-label="Recorrido de la carta">
      <img src={frameSrc(0)} alt="Pizza de Brasato en mitad y mitad" className="h-[70vh] w-full object-cover" />
      <div className="mx-auto w-[min(1120px,calc(100%-2.5rem))] py-12">
        <p className="text-[0.72rem] tracking-[0.22em] text-accent uppercase">
          {BRASATO_INFO.handle} · {BRASATO_INFO.city}
        </p>
        <h2 className="mt-3 font-serif text-5xl text-cream">{BRASATO_INFO.brandName}</h2>
        <p className="mt-4 max-w-2xl text-cream/75">{BRASATO_INFO.baseDescription}</p>
        <div className="mt-10 grid gap-8">
          {featured.map((pizza) => (
            <article key={pizza.id} className="border-t border-cream/15 pt-6">
              <p className="text-[0.72rem] tracking-[0.18em] text-accent uppercase">Destacada · {formatPizzaId(pizza.id)}</p>
              <h3 className="mt-2 font-serif text-3xl">{pizza.name}</h3>
              <p className="mt-2 text-cream/70">{pizza.ingredients}</p>
              <p className="mt-3 font-serif text-3xl">{formatARS(pizza.price)}</p>
              <PizzaActions pizza={pizza} onOpenHalf={onOpenHalf} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ChapterCard({
  chapter,
  index,
  total,
  onOpenHalf,
}: {
  chapter: Chapter;
  index: number;
  total: number;
  onOpenHalf: (pizzaId?: number) => void;
}) {
  return (
    <article
      key={chapter.id}
      className="rise pointer-events-auto absolute right-4 bottom-4 left-4 z-10 max-h-[48vh] overflow-auto rounded-3xl border border-cream/15 bg-ink/70 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.35)] backdrop-blur-xl md:bottom-10 md:left-10 md:w-[28rem] md:p-8"
    >
      <span className="mb-4 block h-px w-10 bg-accent" />
      <p className="text-[0.72rem] tracking-[0.18em] text-cream/70 uppercase">
        {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </p>
      {chapter.kind === "intro" ? (
        <>
          <p className="mt-3 text-[0.72rem] tracking-[0.22em] text-accent uppercase">
            {BRASATO_INFO.handle} · {BRASATO_INFO.city}
          </p>
          <h2 className="mt-2 font-serif text-[clamp(2.4rem,4vw,3.5rem)] leading-[0.95] font-medium">{BRASATO_INFO.brandName}</h2>
          <p className="mt-3 text-cream/75">{BRASATO_INFO.baseDescription}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href="#carta" className="rounded-full bg-accent px-5 py-3 text-sm text-cream">
              Ver la carta
            </a>
            <button type="button" className="rounded-full border border-cream/30 px-5 py-3 text-sm" onClick={() => onOpenHalf()}>
              Mitad y mitad
            </button>
          </div>
          <p className="mt-4 text-[0.68rem] tracking-[0.18em] text-cream/45 uppercase">Deslizá para recorrer</p>
        </>
      ) : null}
      {chapter.kind === "masa" ? (
        <>
          <p className="mt-3 text-[0.72rem] tracking-[0.22em] text-accent uppercase">Masa madre</p>
          <h2 className="mt-2 font-serif text-[clamp(2rem,3.5vw,3rem)] leading-[1.02] font-medium">
            {BRASATO_INFO.highlights[0]}
          </h2>
          <p className="mt-3 text-cream/75">{BRASATO_INFO.highlights[1]}</p>
        </>
      ) : null}
      {chapter.kind === "pizza" ? (
        <>
          <p className="mt-3 text-[0.72rem] tracking-[0.22em] text-accent uppercase">
            Destacada · {formatPizzaId(chapter.pizza.id)}
          </p>
          <h2 className="mt-2 font-serif text-[clamp(2rem,3.6vw,3.2rem)] leading-[0.96] font-medium">{chapter.pizza.name}</h2>
          <p className="mt-3 text-cream/75">{chapter.pizza.ingredients}</p>
          <p className="mt-3 font-serif text-3xl">{formatARS(chapter.pizza.price)}</p>
          <PizzaActions pizza={chapter.pizza} onOpenHalf={onOpenHalf} />
        </>
      ) : null}
      {chapter.kind === "half" ? (
        <>
          <p className="mt-3 text-[0.72rem] tracking-[0.22em] text-accent uppercase">Mitad y mitad</p>
          <h2 className="mt-2 font-serif text-[clamp(2.1rem,4vw,3.3rem)] leading-[0.95] font-medium">Dos variedades, una pizza.</h2>
          <p className="mt-3 text-cream/75">Elegí cualquier combinación de la carta. El precio es el promedio de las dos mitades.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className="rounded-full bg-accent px-5 py-3 text-sm text-cream" onClick={() => onOpenHalf()}>
              Elegir las mitades
            </button>
            <a href="#carta" className="rounded-full border border-cream/30 px-5 py-3 text-sm">
              Ver la carta
            </a>
          </div>
        </>
      ) : null}
    </article>
  );
}

function PizzaActions({ pizza, onOpenHalf }: { pizza: PizzaItem; onOpenHalf: (pizzaId?: number) => void }) {
  const { addPizza } = useCart();

  return (
    <div className="mt-5 flex flex-wrap gap-3">
      <button type="button" className="rounded-full bg-accent px-5 py-3 text-sm text-cream" onClick={() => addPizza(pizza)}>
        Sumar · {formatARS(pizza.price)}
      </button>
      <button type="button" className="rounded-full border border-cream/30 px-5 py-3 text-sm" onClick={() => onOpenHalf(pizza.id)}>
        Mitad y mitad
      </button>
    </div>
  );
}
