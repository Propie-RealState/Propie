import type { PropertyCurrency } from "../../properties/types/property-primitives";

export function formatPrice(
  price: string | number,
  currency: PropertyCurrency = "USD",
) {
  const value = Number(price);

  if (Number.isNaN(value)) {
    return String(price);
  }

  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}
