import { apiFetch } from "../../../../lib/api";

export async function deletePropertyVideo(
  propertyId: string,
  videoId: string,
) {
  // 204 No Content — apiFetch resolves to null.
  return apiFetch<null>(`/properties/${propertyId}/videos/${videoId}`, {
    method: "DELETE",
  });
}
