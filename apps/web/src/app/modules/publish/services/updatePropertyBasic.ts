import { apiFetch } from "../../../../lib/api";
import type { PropertyCurrency } from "../../properties/types/property-primitives";

export async function updatePropertyBasic(
  propertyId: string,
  input: {
    title: string;
    description: string;
    price: number;
    currency: PropertyCurrency;
    bedrooms: number;
    bathrooms: number;
    areaM2: number;
    propertyType: string;
    operationType: string;
  },
) {
  return apiFetch<{ ok: boolean }>(`/properties/${propertyId}/basic`, {
    method: "PATCH",

    body: JSON.stringify(input),
  });
}
