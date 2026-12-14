import { useCart } from "../context/CartContext";

export function Toast() {
  const { notice } = useCart();
  if (!notice) return null;

  return (
    <div className="fixed top-20 left-1/2 z-[70] max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full bg-cream px-4 py-2.5 text-sm text-ink shadow-xl" role="status">
      {notice.text}
    </div>
  );
}
