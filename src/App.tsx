import { useCallback, useState } from "react";
import { BRASATO_INFO } from "./data/menu";
import { CartProvider } from "./context/CartContext";
import { Scrollytelling } from "./components/Scrollytelling";
import { MenuSection } from "./components/MenuSection";
import { HalfModal } from "./components/HalfModal";
import { CartDrawer } from "./components/CartDrawer";
import { CartButton } from "./components/CartButton";
import { Toast } from "./components/Toast";
import { MobileHeader } from "./components/mobile/MobileHeader";
import { MobileHero } from "./components/mobile/MobileHero";
import { MobileCarta } from "./components/mobile/MobileCarta";
import { MobileFooter } from "./components/mobile/MobileFooter";
import { MobileCartSheet } from "./components/mobile/MobileCartSheet";
import { useIsMobile } from "./hooks/useIsMobile";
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
  const mobile = useIsMobile();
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

  if (mobile) {
    return (
      <>
        <h1 className="sr-only">
          {BRASATO_INFO.brandName}, pizzas de masa madre en {BRASATO_INFO.city}
        </h1>
        <div className="mobile-shell">
          <MobileHeader onOpenCart={openCart} />
          <main>
            <MobileHero />
            <MobileCarta onOpenHalf={openHalf} />
          </main>
          <MobileFooter />
        </div>
        <HalfModal open={half.open} seedId={half.seedId} onClose={closeHalf} onAdded={openCart} />
        <MobileCartSheet open={cartOpen} onClose={closeCart} />
        <Toast />
      </>
    );
  }

  return (
    <>
      <h1 className="sr-only">
        {BRASATO_INFO.brandName}, pizzas de masa madre en {BRASATO_INFO.city}
      </h1>
      <div id="page-scroll" className="relative z-[1]">
        <main>
          <Scrollytelling />
          <MenuSection onOpenHalf={openHalf} />
        </main>
        <footer className="relative z-[3] border-t border-cream/10 bg-ink px-5 pt-12 pb-28 text-cream max-md:pb-[calc(6.75rem+env(safe-area-inset-bottom))]">
          <div className="mx-auto flex w-[min(1120px,100%)] flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <img src={publicAsset("logo.png")} alt="" width="72" height="72" className="h-[72px] w-[72px] rounded-full object-cover" />
              <p className="mt-3 text-cream/70">
                {BRASATO_INFO.handle}
                <br />
                {BRASATO_INFO.city}
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 text-cream/70 sm:items-end sm:text-right">
              <a
                href={whatsAppChatUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 text-cream underline decoration-cream/40 underline-offset-4"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true" fill="currentColor">
                  <path d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.44 1.34 4.94L2 22l5.38-1.4a10 10 0 0 0 4.66 1.18h.01c5.46 0 9.89-4.4 9.89-9.83C21.94 6.4 17.5 2 12.04 2Zm5.75 13.98c-.24.68-1.4 1.25-1.94 1.33-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.26-4.79-4.2-4.93-4.39-.14-.19-1.15-1.53-1.15-2.92 0-1.39.73-2.07.99-2.35.26-.28.56-.35.75-.35h.54c.17 0 .4-.06.62.47.24.58.8 2 .87 2.14.07.14.12.31.02.5-.1.19-.14.31-.28.48-.14.16-.3.37-.42.5-.14.14-.28.29-.12.56.16.28.71 1.17 1.53 1.9 1.05.93 1.94 1.22 2.21 1.36.28.14.44.12.6-.07.17-.19.7-.81.89-1.09.19-.28.37-.23.62-.14.26.09 1.63.77 1.91.91.28.14.47.21.54.33.07.12.07.68-.17 1.36Z" />
                </svg>
                WhatsApp
              </a>
              <a href={`tel:+${BRASATO_INFO.whatsappNumber}`} className="inline-flex min-h-10 items-center underline decoration-cream/30 underline-offset-4">
                {formatPhone(BRASATO_INFO.phone)}
              </a>
              <a href="#carta" className="inline-flex min-h-10 items-center underline decoration-cream/30 underline-offset-4">
                Carta
              </a>
            </div>
          </div>
        </footer>
      </div>
      <CartButton onOpen={openCart} />
      <HalfModal open={half.open} seedId={half.seedId} onClose={closeHalf} onAdded={openCart} />
      <CartDrawer open={cartOpen} onClose={closeCart} onOpenHalf={() => openHalf()} />
      <Toast />
    </>
  );
}
