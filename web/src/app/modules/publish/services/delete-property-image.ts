import { apiFetch } from "../../../../lib/api";

export async function deletePropertyImage(
  propertyId: string,
  imageId: string,
) {
  // 204 No Content — apiFetch resolves to null.
  return apiFetch<null>(`/properties/${propertyId}/images/${imageId}`, {
    method: "DELETE",
  });
}
