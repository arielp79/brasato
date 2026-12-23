import { useCart } from "../../context/CartContext";
import { publicAsset } from "../../lib/frames";

type MobileHeaderProps = {
  onOpenCart: () => void;
};

export function MobileHeader({ onOpenCart }: MobileHeaderProps) {
  const { count } = useCart();

  return (
    <header className="mobile-header">
      <a href="#film" className="mobile-header-logo" aria-label="Brasato & Co">
        <img src={publicAsset("logo-brasato-blanco.svg")} alt="Brasato & Co" />
      </a>
      <button
        type="button"
        className="mobile-cart-btn"
        onClick={onOpenCart}
        aria-label={count ? `Abrir pedido, ${count} pizzas` : "Abrir pedido"}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M6 7h15l-1.4 8.2a2 2 0 0 1-2 1.6H9.2a2 2 0 0 1-2-1.7L6 7Z" />
          <path d="M6 7 5.2 4H3" />
          <circle cx="10" cy="20" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="17" cy="20" r="1.2" fill="currentColor" stroke="none" />
        </svg>
        {count > 0 ? <span className="mobile-cart-badge">{count}</span> : null}
      </button>
    </header>
  );
}
