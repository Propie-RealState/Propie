import type {
  PropertyCurrency,
  PropertyOperationType,
  PropertyType,
} from "../../properties/types/property-primitives";

export type MapMode =
  | "explore"
  | "nearby";

export type MapBounds = {
  nelat: number;
  nelng: number;
  swlat: number;
  swlng: number;
};

export type MapFilters = {
  operationType?: PropertyOperationType;
  propertyType?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
};

export type MapViewport = {
  latitude: number;
  longitude: number;
  zoom: number;
};

export type PropertyPin = {
  type: "property";
  id: string;
  lat: number;
  lng: number;
  price: number;
  currency: PropertyCurrency;
  operationType: string;
  propertyType: string;
  coverImage: string | null;
  bedrooms?: number;
  location: string | null;
};

export type ClusterPin = {
  type: "cluster";
  clusterId: string;
  lat: number;
  lng: number;
  count: number;
};

export type MapResult =
  | PropertyPin
  | ClusterPin;

export type PropertiesMapResponse = {
  items: MapResult[];
};

export type NearbyProperty =
  PropertyPin & {
    distanceMeters: number;
  };

export type NearbyPropertiesResponse = {
  items: NearbyProperty[];
  limit: number;
  offset: number;
};
