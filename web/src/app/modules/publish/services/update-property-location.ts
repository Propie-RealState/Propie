import { apiFetch } from "../../../../lib/api";

type UpdatePropertyLocationInput = {
  country: string;
  province: string;
  city: string;
  neighborhood: string;
  address: string;
  lat: number;
  lng: number;
};

export async function updatePropertyLocation(
  propertyId: string,
  input: UpdatePropertyLocationInput
) {
  // Reply is the raw updated-location row (no envelope); callers ignore it.
  return apiFetch(
    `/properties/${propertyId}/location`,
    {
      method:
        "PATCH",
      body:
        JSON.stringify(input),
    },
  );
}
