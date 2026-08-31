import type { User } from "../../context/AuthContext";
import { apiFetch } from "../../lib/api";

/**
 * POST /auth/login success body.
 * Backend: `auth.routes` `{ success: true, data: login() }`
 * where `login()` returns `{ accessToken, refreshToken, user: buildAuthUserPayload(...) }`.
 */
export type LoginResult = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

type LoginApiEnvelope = {
  success: boolean;
  data: LoginResult;
};

export async function loginWithPassword(
  email: string,
  password: string,
): Promise<LoginResult> {
  const response = await apiFetch<LoginApiEnvelope>("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
    }),
  });

  return response.data;
}

/** Maps `apiFetch` thrown `{ success: false, error: { message } }` bodies. */
export function getLoginErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "error" in error) {
    const payload = (error as { error?: { message?: unknown } }).error;
    if (typeof payload?.message === "string") {
      return payload.message;
    }
  }

  return "Error al iniciar sesión";
}
