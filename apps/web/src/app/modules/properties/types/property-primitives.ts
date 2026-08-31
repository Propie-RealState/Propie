export const PROPERTY_CURRENCIES = ["USD", "ARS"] as const;

export type PropertyCurrency = (typeof PROPERTY_CURRENCIES)[number];

export const PROPERTY_TYPES = [
  "HOUSE",
  "APARTMENT",
  "LAND",
  "COMMERCIAL",
  "OFFICE",
] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_OPERATION_TYPES = [
  "SALE",
  "RENT",
  "TEMPORARY",
] as const;

export type PropertyOperationType =
  (typeof PROPERTY_OPERATION_TYPES)[number];
