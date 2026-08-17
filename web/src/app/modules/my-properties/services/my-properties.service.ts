import { apiFetch } from "../../../../lib/api";
import type { OwnedProperty } from "../types/my-properties.types";

export async function getMyProperties(
  signal?: AbortSignal,
): Promise<OwnedProperty[]> {
  return apiFetch<OwnedProperty[]>("/properties/mine", { signal });
}
