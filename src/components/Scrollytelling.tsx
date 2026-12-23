import { useEffect, useRef, useState } from "react";
import { BRASATO_INFO } from "../data/menu";
import { FrameCache, detectFrameCount, loadFrame, preloadAllFrames, publicAsset } from "../lib/frames";

const PARALLAX_SHIFT = 0.04;
const FRAME_SCALE = 0.8;
const FRAME_RIGHT_OVERFLOW = 0.08;
const MOBILE_MAX = 768;
const MOBILE_LERP = 0.16;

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

function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < MOBILE_MAX);

  useEffect(() => {
    const apply = () => setMobile(window.innerWidth < MOBILE_MAX);
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);

  return mobile;
}

function readSvh() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;height:100svh;width:0";
  document.body.appendChild(probe);
  const height = probe.offsetHeight || window.innerHeight;
  probe.remove();
  return height;
}

export function Scrollytelling() {
  const reduce = usePrefersReducedMotion();
  const mobile = useIsMobile();
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const chromeRef = useRef<HTMLImageElement>(null);
  const [frameCount, setFrameCount] = useState(0);
  const [runway, setRunway] = useState(0);
  const [heroHeight, setHeroHeight] = useState(() => (typeof window === "undefined" ? 0 : window.innerHeight));

  useEffect(() => {
    let cancelled = false;
    void detectFrameCount().then((count) => {
      if (!cancelled) setFrameCount(count);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!frameCount || reduce) {
      setRunway(0);
      return;
    }

    let lockedWidth = window.innerWidth;
    let lockedHeight = mobile ? readSvh() : window.innerHeight;
    setHeroHeight(lockedHeight);

    const apply = () => {
      if (mobile && window.innerWidth === lockedWidth) return;
      lockedWidth = window.innerWidth;
      lockedHeight = mobile ? readSvh() : window.innerHeight;
      setHeroHeight(lockedHeight);
      const perFrame = window.innerWidth < MOBILE_MAX ? 22 : 36;
      setRunway(frameCount * perFrame + lockedHeight);
    };

    const perFrame = mobile ? 22 : 36;
    setRunway(frameCount * perFrame + lockedHeight);
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [frameCount, reduce, mobile]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !frameCount || mobile) return;

    const cache = new FrameCache(frameCount);
    let current = reduce ? frameCount - 1 : 0;
    let raf = 0;

    const paint = () => {
      const image = cache.get(current);
      if (image) drawCover(canvas, image, false);
    };

    const sync = () => {
      raf = 0;
      let progress = 0;
      if (!reduce) {
        const section = sectionRef.current;
        if (section) {
          const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
          progress = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / scrollable));
          current = Math.min(frameCount - 1, Math.round(progress * (frameCount - 1)));
        }
      }

      const shift = reduce ? 0 : progress * window.innerHeight * PARALLAX_SHIFT;
      canvas.style.transform = `translate3d(0, ${shift}px, 0)`;
      revealStory(storyRef.current, reduce ? 1 : progress);
      syncHeroChrome(hintRef.current, ctaRef.current, chromeRef.current, storyRef.current, reduce ? 1 : progress, false);

      cache.touch(current, paint);
      paint();
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };

    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      cache.dispose();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", sync);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [frameCount, reduce, runway, mobile]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !frameCount || !mobile) return;

    let cancelled = false;
    let frames: HTMLImageElement[] = [];
    let ready = false;
    let current = reduce ? frameCount - 1 : 0;
    let target = 0;
    let smooth = 0;
    let raf = 0;
    let lockedHeight = heroHeight || readSvh();

    const paint = (index: number) => {
      const image = frames[index];
      if (image) drawCover(canvas, image, true);
    };

    const readProgress = () => {
      const section = sectionRef.current;
      if (!section || reduce) return reduce ? 1 : 0;
      const scrollable = Math.max(1, section.offsetHeight - lockedHeight);
      return Math.min(1, Math.max(0, -section.getBoundingClientRect().top / scrollable));
    };

    const render = (progress: number) => {
      current = Math.min(frameCount - 1, Math.round(progress * (frameCount - 1)));
      const shift = reduce ? 0 : progress * lockedHeight * PARALLAX_SHIFT;
      canvas.style.transform = `translate3d(0, ${shift}px, 0)`;
      revealStory(storyRef.current, reduce ? 1 : progress);
      syncHeroChrome(
        hintRef.current,
        ctaRef.current,
        chromeRef.current,
        storyRef.current,
        reduce ? 1 : progress,
        true,
        lockedHeight,
        stageRef.current,
      );
      paint(current);
    };

    const tick = () => {
      raf = 0;
      if (cancelled) return;
      target = readProgress();
      if (!ready && !reduce) {
        render(0);
        raf = requestAnimationFrame(tick);
        return;
      }
      smooth += (target - smooth) * MOBILE_LERP;
      if (Math.abs(target - smooth) < 0.00035) smooth = target;
      render(smooth);
      if (Math.abs(target - smooth) >= 0.00035 || !ready) raf = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    let lockedWidth = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth >= MOBILE_MAX) return;
      if (window.innerWidth === lockedWidth) {
        kick();
        return;
      }
      lockedWidth = window.innerWidth;
      lockedHeight = readSvh();
      kick();
    };

    void loadFrame(0).then((image) => {
      if (cancelled) return;
      frames[0] = image;
      paint(0);
    });

    void preloadAllFrames(frameCount).then((images) => {
      if (cancelled) return;
      frames = images;
      ready = true;
      kick();
    });

    kick();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelled = true;
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", onResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [frameCount, reduce, runway, mobile, heroHeight]);

  return (
    <section
      id="film"
      ref={sectionRef}
      className="relative z-0"
      style={{ height: runway ? `${runway}px` : mobile ? "100svh" : "100dvh" }}
      aria-label="Brasato"
    >
      <div
        ref={stageRef}
        className={`pointer-events-none fixed inset-x-0 top-0 z-0 overflow-hidden bg-black will-change-[opacity] ${mobile ? "h-[100svh]" : "inset-0"}`}
        aria-hidden="true"
      >
        <canvas
          ref={canvasRef}
          className={`absolute left-0 w-full max-w-none will-change-transform ${
            mobile ? "top-0 h-full" : "top-[-4%] h-[108%]"
          }`}
        />
      </div>
      <div
        className={`pointer-events-none fixed z-[1] ${
          mobile
            ? "top-6 left-5 w-[min(172px,46vw)]"
            : "top-5 left-5 w-[min(462px,calc(100vw-10.75rem))] sm:top-7 sm:left-8 sm:w-[min(554px,calc(100vw-12rem))]"
        }`}
      >
        <img
          ref={chromeRef}
          src={publicAsset("logo-brasato-blanco.svg")}
          alt="Brasato & Co"
          className="hero-logo h-auto w-full max-w-none will-change-[opacity,transform]"
        />
        <div
          ref={storyRef}
          className={`hero-story ${mobile ? "mt-0" : "mt-4 max-w-[28rem] rounded-2xl px-3 py-3 sm:mt-6 sm:px-0 sm:py-0"}`}
        >
          {BRASATO_INFO.highlights.map((line) => (
            <p
              key={line}
              data-story-line
              className={`m-0 mb-2 font-serif leading-snug text-white will-change-[opacity,transform] ${
                mobile ? "text-[1.05rem]" : "text-[1.02rem] sm:mb-2.5 sm:text-[1.35rem]"
              }`}
            >
              {line}
            </p>
          ))}
        </div>
      </div>
      <a
        ref={ctaRef}
        href="#carta"
        className="hero-cta fixed top-5 right-5 z-[4] rounded-full border border-white/35 bg-black/35 px-4 py-2 text-sm text-white backdrop-blur-sm will-change-[opacity,transform] sm:top-7 sm:right-8"
        onClick={(event) => {
          const carta = document.getElementById("carta");
          if (!carta) return;
          event.preventDefault();
          window.scrollTo({ top: carta.getBoundingClientRect().top + window.scrollY, behavior: "smooth" });
        }}
      >
        Ver la carta
      </a>
      <div
        ref={hintRef}
        className="hero-scroll-hint pointer-events-none fixed bottom-6 left-1/2 z-[2] flex -translate-x-1/2 flex-col items-center gap-2 text-white will-change-[opacity,transform]"
      >
        <span className="text-[0.68rem] tracking-[0.28em] uppercase">Deslizá</span>
        <span className="hero-scroll-arrow" aria-hidden="true" />
      </div>
    </section>
  );
}

function syncHeroChrome(
  hint: HTMLDivElement | null,
  cta: HTMLAnchorElement | null,
  chrome: HTMLImageElement | null,
  story: HTMLDivElement | null,
  progress: number,
  mobile: boolean,
  viewHeight = window.innerHeight,
  stage: HTMLDivElement | null = null,
) {
  const scrolled = window.scrollY > 16 || progress > 0.02;
  if (hint) {
    hint.style.opacity = scrolled ? "0" : "1";
    hint.style.transform = `translate3d(-50%, ${scrolled ? 8 : 0}px, 0)`;
  }
  const carta = document.getElementById("carta");
  const height = mobile ? viewHeight : window.innerHeight;
  const cartaTop = carta ? carta.getBoundingClientRect().top : viewHeight;
  if (cta) {
    const cartaVisible = cartaTop < height * 0.72;
    cta.style.opacity = cartaVisible ? "0" : "1";
    cta.style.pointerEvents = cartaVisible ? "none" : "auto";
  }
  const fadeStart = height * 0.98;
  const fadeEnd = height * 0.42;
  const hideAmount = mobile ? Math.min(1, Math.max(0, (fadeStart - cartaTop) / Math.max(1, fadeStart - fadeEnd))) : 0;
  const hide = mobile && hideAmount >= 0.98;
  if (chrome) {
    if (mobile) {
      chrome.style.setProperty("opacity", String(1 - hideAmount), "important");
      chrome.style.transform = `translate3d(0, ${hideAmount * -10}px, 0)`;
    } else {
      chrome.style.removeProperty("opacity");
      chrome.style.transform = "";
    }
    chrome.style.transition = "";
    chrome.style.visibility = hide ? "hidden" : "visible";
  }
  if (story && mobile) {
    story.style.opacity = String(1 - hideAmount);
    story.style.transform = `translate3d(0, ${hideAmount * 16}px, 0)`;
    story.style.transition = "";
    story.style.visibility = hide ? "hidden" : "visible";
  }
  if (stage && mobile) {
    stage.style.opacity = String(1 - hideAmount);
  } else if (stage) {
    stage.style.opacity = "";
  }
}

function revealStory(story: HTMLDivElement | null, progress: number) {
  if (!story) return;

  story.style.backgroundColor = "transparent";

  const lines = story.querySelectorAll<HTMLElement>("[data-story-line]");
  const total = lines.length;
  if (!total) return;

  lines.forEach((line, index) => {
    const start = 0.04 + (index / total) * 0.58;
    const end = start + 0.12;
    const opacity = progress <= start ? 0 : progress >= end ? 1 : (progress - start) / (end - start);
    line.style.opacity = String(opacity);
    line.style.color = "#ffffff";
    line.style.transform = `translate3d(0, ${(1 - opacity) * 14}px, 0)`;
  });
}

function drawCover(canvas: HTMLCanvasElement, image: HTMLImageElement, mobile: boolean) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height || !image.naturalWidth || !image.naturalHeight) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  const scale = Math.max(pixelWidth / image.naturalWidth, pixelHeight / image.naturalHeight) * (mobile ? 0.54 : FRAME_SCALE);
  const destWidth = image.naturalWidth * scale;
  const destHeight = image.naturalHeight * scale;
  const destX = mobile
    ? (pixelWidth - destWidth) / 2
    : pixelWidth - destWidth + pixelWidth * FRAME_RIGHT_OVERFLOW;
  const destY = mobile ? pixelHeight * 0.13 : (pixelHeight - destHeight) / 2;

  context.fillStyle = "#000000";
  context.fillRect(0, 0, pixelWidth, pixelHeight);
  context.drawImage(image, destX, destY, destWidth, destHeight);
  fadeFrameEdges(context, destX, destY, destWidth, destHeight);
}

function fadeFrameEdges(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const fadeX = Math.max(24, width * 0.08);
  const fadeY = Math.max(24, height * 0.1);

  const left = context.createLinearGradient(x, 0, x + fadeX, 0);
  left.addColorStop(0, "#000000");
  left.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = left;
  context.fillRect(x, y, fadeX, height);

  const right = context.createLinearGradient(x + width, 0, x + width - fadeX, 0);
  right.addColorStop(0, "#000000");
  right.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = right;
  context.fillRect(x + width - fadeX, y, fadeX, height);

  const top = context.createLinearGradient(0, y, 0, y + fadeY);
  top.addColorStop(0, "#000000");
  top.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = top;
  context.fillRect(x, y, width, fadeY);

  const bottom = context.createLinearGradient(0, y + height, 0, y + height - fadeY);
  bottom.addColorStop(0, "#000000");
  bottom.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = bottom;
  context.fillRect(x, y + height - fadeY, width, fadeY);
}
