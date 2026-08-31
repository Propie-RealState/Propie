import { apiFetch } from "../../../../lib/api";

export type MediaOrderItem = {
  id: string;
  type: "image" | "video";
};

export async function updatePropertyMediaOrder(
  propertyId: string,
  media: MediaOrderItem[],
) {
  // 204 No Content — apiFetch resolves to null.
  return apiFetch<null>(`/properties/${propertyId}/media/order`, {
    method: "PATCH",
    body: JSON.stringify({ media }),
  });
}
