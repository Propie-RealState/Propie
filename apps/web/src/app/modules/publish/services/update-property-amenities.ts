import { apiFetch }
  from "../../../../lib/api";

export async function updatePropertyAmenities(
  propertyId: string,

  amenities: string[]
) {

  return apiFetch<{ success: boolean }>(
    `/properties/${propertyId}/amenities`,
    {
      method: "PATCH",

      body: JSON.stringify({
        amenities,
      }),
    }
  );
}