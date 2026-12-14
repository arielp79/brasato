import { BRASATO_INFO } from "../data/menu";

export function StorySection() {
  return (
    <section id="historia" className="scroll-mt-24 bg-ink px-4 py-16 text-cream sm:px-5 md:py-24">
      <div className="mx-auto w-[min(1120px,100%)]">
        <div className="grid items-end gap-6 md:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-[0.72rem] tracking-[0.22em] text-accent uppercase">
              {BRASATO_INFO.handle} · {BRASATO_INFO.city}
            </p>
            <h2 className="mt-3 font-serif text-[clamp(3rem,7vw,5.4rem)] leading-[0.9] font-medium">Masa madre, frío y leña.</h2>
          </div>
          <p className="max-w-xl text-lg text-cream/75">{BRASATO_INFO.baseDescription}</p>
        </div>

        <ol className="mt-14 list-none p-0">
          {BRASATO_INFO.highlights.map((item, index) => (
            <li key={item} className="grid grid-cols-[3.2rem_1fr] gap-3 border-t border-cream/15 py-5">
              <span className="font-serif text-xl text-accent">{String(index + 1).padStart(2, "0")}</span>
              <p className="m-0">{item}</p>
            </li>
          ))}
        </ol>

        <div className="mt-16">
          <h3 className="font-serif text-4xl font-medium">La masa madre</h3>
          <ul className="mt-6 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {BRASATO_INFO.sourdoughBenefits.map((benefit) => (
              <li key={benefit} className="rounded-2xl border border-cream/10 bg-white/[0.03] px-4 py-5">
                {benefit}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
