import { apiFetch } from "../../../../lib/api";
import type { RegisterData, RegisterRole } from "../context/RegisterContext";
import {
  buildRegisterPayload,
  type RegisterApiResponse,
} from "./buildRegisterPayload";

export type { RegisterApiResponse };

type MainGoal = "PUBLISH" | "EXPLORE";

/**
 * POST /auth/register.
 * Backend (`register.route.ts`) replies 201:
 * `{ success: true, data: { email, requiresVerification: true } }`.
 */
export async function submitRegister(
  data: RegisterData,
  role: RegisterRole | "CLIENT",
  mainGoal: MainGoal,
): Promise<RegisterApiResponse> {
  const payload = buildRegisterPayload(data, role, mainGoal);
  const response = await apiFetch<RegisterApiResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (!response?.data?.requiresVerification || !response?.data?.email) {
    throw new Error("INVALID_REGISTER_RESPONSE");
  }

  return response;
}
