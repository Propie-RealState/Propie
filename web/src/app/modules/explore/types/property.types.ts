import type { PropertyCurrency } from "../../properties/types/property-primitives";

export interface Property {
  id: string;

  title: string;

  location: string;

  price: string;

  currency: PropertyCurrency;

  propertyType: string;

  operationType: string;

  coverImage: string | null;

  rooms?: number;

  bathrooms?: number;

  sqm?: number;
}
