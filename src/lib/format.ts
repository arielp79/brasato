export function formatARS(value: number) {
  const formatted = new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 0,
  }).format(value);
  return `$${formatted}`;
}

export function formatPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return phone;
}

export function formatPizzaId(id: number) {
  return Number.isInteger(id) ? String(id) : String(id);
}

export function formatCarouselNumber(index: number) {
  return `N° ${String(index + 1).padStart(2, "0")}`;
}

export function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
