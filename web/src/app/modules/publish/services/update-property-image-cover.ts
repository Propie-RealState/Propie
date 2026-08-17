import { apiFetch } from "../../../../lib/api";

export async function updatePropertyImageCover(
  propertyId: string,
  imageId: string,
) {
  // Backend replies 204 No Content; apiFetch resolves to null.
  await apiFetch<null>(`/properties/${propertyId}/images/${imageId}/cover`, {
    method: "PATCH",
  });
}
