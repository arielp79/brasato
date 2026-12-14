import { useCallback, useState } from "react";
import { BRASATO_INFO } from "./data/menu";
import { CartProvider } from "./context/CartContext";
import { Header } from "./components/Header";
import { Scrollytelling } from "./components/Scrollytelling";
import { StorySection } from "./components/StorySection";
import { MenuSection } from "./components/MenuSection";
import { HalfModal } from "./components/HalfModal";
import { CartDrawer } from "./components/CartDrawer";
import { Toast } from "./components/Toast";
import { formatPhone } from "./lib/format";
import { whatsAppChatUrl } from "./lib/whatsapp";
import { publicAsset } from "./lib/frames";

export function App() {
  return (
    <CartProvider>
      <Shell />
    </CartProvider>
  );
}

function Shell() {
  const [cartOpen, setCartOpen] = useState(false);
  const [half, setHalf] = useState<{ open: boolean; seedId: number | null }>({ open: false, seedId: null });

  const openHalf = useCallback((pizzaId?: number) => {
    setCartOpen(false);
    setHalf({ open: true, seedId: pizzaId ?? null });
  }, []);

  const closeHalf = useCallback(() => {
    setHalf((current) => ({ ...current, open: false }));
  }, []);

  const openCart = useCallback(() => {
    setHalf((current) => ({ ...current, open: false }));
    setCartOpen(true);
  }, []);

  const closeCart = useCallback(() => setCartOpen(false), []);

  return (
    <>
      <h1 className="sr-only">
        {BRASATO_INFO.brandName}, pizzas de masa madre en {BRASATO_INFO.city}
      </h1>
      <Header onOpenCart={openCart} onOpenHalf={() => openHalf()} />
      <main>
        <Scrollytelling onOpenHalf={openHalf} />
        <StorySection />
        <MenuSection onOpenHalf={openHalf} />
      </main>
      <footer className="border-t border-cream/10 bg-ink px-4 py-12 text-cream sm:px-5">
        <div className="mx-auto flex w-[min(1120px,100%)] flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <img src={publicAsset("logo.png")} alt="" width="72" height="72" className="h-[72px] w-[72px] rounded-full object-cover" />
            <strong className="mt-3 block font-serif text-4xl font-medium">{BRASATO_INFO.brandName}</strong>
            <p className="mt-2 text-cream/70">
              {BRASATO_INFO.handle}
              <br />
              {BRASATO_INFO.city}
            </p>
          </div>
          <div className="flex flex-col items-start gap-2">
            <a href={`tel:+${BRASATO_INFO.whatsappNumber}`}>{formatPhone(BRASATO_INFO.phone)}</a>
            <a href={whatsAppChatUrl()} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            <a href="#carta">Carta</a>
          </div>
        </div>
      </footer>
      <HalfModal open={half.open} seedId={half.seedId} onClose={closeHalf} onAdded={openCart} />
      <CartDrawer open={cartOpen} onClose={closeCart} onOpenHalf={() => openHalf()} />
      <Toast />
    </>
  );
}
