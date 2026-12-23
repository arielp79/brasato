import { BRASATO_INFO } from "../../data/menu";
import { formatPhone } from "../../lib/format";
import { publicAsset } from "../../lib/frames";
import { whatsAppChatUrl } from "../../lib/whatsapp";

export function MobileFooter() {
  return (
    <footer className="mobile-footer">
      <img src={publicAsset("logo.png")} alt="Brasato" width="72" height="72" />
      <p>{BRASATO_INFO.handle}</p>
      <p>{BRASATO_INFO.city}</p>
      <a href={`tel:+${BRASATO_INFO.whatsappNumber}`}>{formatPhone(BRASATO_INFO.phone)}</a>
      <nav>
        <a href="#carta">Carta</a>
        <a href={whatsAppChatUrl()} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </a>
      </nav>
    </footer>
  );
}
