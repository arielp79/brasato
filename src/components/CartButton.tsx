import { useEffect, useRef, useState } from "react";
import { useCart } from "../context/CartContext";
import { formatARS } from "../lib/format";

type CartButtonProps = {
  onOpen: () => void;
};

export function CartButton({ onOpen }: CartButtonProps) {
  const { count, total, notice } = useCart();
  const [pop, setPop] = useState(false);
  const seen = useRef(0);

  useEffect(() => {
    if (!notice || notice.tick === seen.current) return;
    seen.current = notice.tick;
    setPop(true);
    const timeout = window.setTimeout(() => setPop(false), 360);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`cart-fab fixed right-4 bottom-4 z-[40] flex items-center gap-3 rounded-full border border-cream/20 bg-ink/90 px-4 py-3 text-cream shadow-lg backdrop-blur-sm max-md:right-[max(0.75rem,env(safe-area-inset-right))] max-md:bottom-[max(0.75rem,env(safe-area-inset-bottom))] max-md:h-12 max-md:w-12 max-md:justify-center max-md:gap-0 max-md:px-0 max-md:py-0 md:right-6 md:bottom-6 ${pop ? "cart-pop" : ""}`}
      aria-label={count ? `Abrir pedido, ${count} pizzas, ${formatARS(total)}` : "Abrir pedido"}
    >
      <span className="relative inline-flex h-6 w-6 items-center justify-center" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M6 7h15l-1.4 8.2a2 2 0 0 1-2 1.6H9.2a2 2 0 0 1-2-1.7L6 7Z" />
          <path d="M6 7 5.2 4H3" />
          <circle cx="10" cy="20" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="17" cy="20" r="1.2" fill="currentColor" stroke="none" />
        </svg>
        {count > 0 ? (
          <span className="absolute -top-2 -right-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-logo px-1 text-[0.68rem] text-cream">
            {count}
          </span>
        ) : null}
      </span>
      <span className="text-sm max-md:hidden">{count ? formatARS(total) : "Pedido"}</span>
    </button>
  );
}
