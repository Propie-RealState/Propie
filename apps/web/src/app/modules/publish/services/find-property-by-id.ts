import { apiFetch }
  from "../../../../lib/api";
import type { RawMediaSource } from "../../../../lib/media/media-asset";

/**
 * GET /properties/:id raw payload (no envelope): property columns plus the
 * media arrays consumed by buildMediaAssets. Only the fields consumed by the
 * frontend are modeled; extra backend fields pass through untyped.
 */
export type ApiPropertyDetail = RawMediaSource & {
  id: string;
  property_type?: string;
  operation_type?: string;
  title?: string | null;
  description?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  area_m2?: number | null;
  price?: number | null;
  currency?: string | null;
  country?: string | null;
  province?: string | null;
  city?: string | null;
  neighborhood?: string | null;
  address?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
};

export async function findPropertyById(
  propertyId: string
) {

  return apiFetch<ApiPropertyDetail>(
    `/properties/${propertyId}`
  );
}