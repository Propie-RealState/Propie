import type {
  PropertyCurrency,
  PropertyOperationType,
  PropertyType,
} from "../../properties/types/property-primitives";

export type PublishMode = "create" | "edit";

/** Wizard UI labels for listingType (SALE/RENT/TEMPORARY). */
export type WizardOperationType = "venta" | "alquiler" | "temporario";

export interface PropertyPublishData {
  publishMode: PublishMode | null;

  propertyId: string | null;

  propertyType: PropertyType | null;
  listingType: PropertyOperationType | null;

  title: string;
  description: string;

  country: string;
  province: string;
  city: string;
  neighborhood: string;
  address: string;
  lat: number | null;
  lng: number | null;

  bedrooms: number | null;
  bathrooms: number | null;
  areaM2: number | null;

  price: number | null;

  currency: PropertyCurrency;

  images: string[];

  commercializationType?: string;

  amenities: string[];
}
