import { BRASATO_INFO } from "../data/menu";
import { useCart } from "../context/CartContext";
import { publicAsset } from "../lib/frames";

type HeaderProps = {
  onOpenCart: () => void;
  onOpenHalf: () => void;
};

export function Header({ onOpenCart, onOpenHalf }: HeaderProps) {
  const { count } = useCart();

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-cream/10 bg-ink/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-14 w-[min(1180px,calc(100%-1.25rem))] items-center justify-between gap-2 sm:h-16">
        <a className="flex min-w-0 items-center gap-2.5 font-serif text-2xl text-cream no-underline" href="#film">
          <img src={publicAsset("logo.png")} alt={BRASATO_INFO.brandName} width="44" height="44" className="h-10 w-10 rounded-full object-cover sm:h-11 sm:w-11" />
          <span className="hidden sm:inline" aria-hidden="true">
            {BRASATO_INFO.brandName}
          </span>
        </a>
        <nav className="flex shrink-0 items-center gap-1 sm:gap-2" aria-label="Secciones">
          <a className="hidden min-h-11 items-center px-2 text-sm no-underline sm:inline-flex" href="#historia">
            Historia
          </a>
          <a className="inline-flex min-h-11 items-center px-2.5 text-sm no-underline" href="#carta">
            Carta
          </a>
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-full border border-cream/25 px-3 text-sm"
            onClick={onOpenHalf}
          >
            <span className="sm:hidden">Mitad</span>
            <span className="hidden sm:inline">Mitad y mitad</span>
          </button>
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-3 text-sm text-cream"
            onClick={onOpenCart}
            aria-label={`Abrir pedido, ${count} ${count === 1 ? "pizza" : "pizzas"}`}
          >
            <BagIcon />
            <span className="hidden sm:inline">Pedido</span>
            <strong className="min-w-4 text-center font-medium">{count}</strong>
          </button>
        </nav>
      </div>
    </header>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        d="M6.5 8.5h11l-.8 10.2a1.5 1.5 0 0 1-1.5 1.3H8.8a1.5 1.5 0 0 1-1.5-1.3L6.5 8.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
