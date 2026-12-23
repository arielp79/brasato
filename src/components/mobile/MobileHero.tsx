import { publicAsset } from "../../lib/frames";

export function MobileHero() {
  const goToCarta = () => {
    const carta = document.getElementById("carta");
    if (!carta) return;
    const header = document.querySelector(".mobile-header");
    const offset = header instanceof HTMLElement ? header.offsetHeight : 56;
    window.scrollTo({ top: carta.getBoundingClientRect().top + window.scrollY - offset, behavior: "smooth" });
  };

  return (
    <section id="film" className="mobile-hero" aria-label="Brasato">
      <img
        className="mobile-hero-pizza"
        src={publicAsset("frames/frame_0120.png")}
        alt="Pizza de masa madre recién salida del horno"
      />
      <div className="mobile-hero-copy">
        <h2>
          Masa Madre
          <br />
          100% natural
        </h2>
        <p>Maduración de 48 hs · Horno a leña 450°</p>
        <p className="mobile-hero-place">Emprendimiento de Cipolletti</p>
        <button type="button" className="mobile-hero-cta" onClick={goToCarta}>
          Ver la carta ↓
        </button>
      </div>
      <div className="mobile-hero-hint" aria-hidden="true">
        <span>Deslizá</span>
        <span className="mobile-hero-arrow" />
      </div>
    </section>
  );
}
