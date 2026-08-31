export type GeoPermissionState = "granted" | "prompt" | "denied" | "unsupported";

export type GeoCoordinates = {
  lat: number;
  lng: number;
};

export type SyncLocationResult =
  | { status: "persisted"; coordinates: GeoCoordinates }
  | { status: "prompt_needed" }
  | { status: "denied" }
  | { status: "skipped" }
  | { status: "unsupported" }
  | { status: "not_authenticated" }
  | { status: "error" };

export const AUTH_SESSION_READY_EVENT = "auth:session-ready";
const GEO_PROMPT_SHOWN_KEY = "propie_geo_prompt_shown";
const GEO_STATUS_KEY = "propie_geo_status";
const GEO_BANNER_DISMISSED_KEY = "propie_geo_banner_dismissed";

export function hasAccessToken() {
  return Boolean(localStorage.getItem("accessToken"));
}

export function markGeoPromptShown() {
  localStorage.setItem(GEO_PROMPT_SHOWN_KEY, "1");
}

export function hasGeoPromptShown() {
  return localStorage.getItem(GEO_PROMPT_SHOWN_KEY) === "1";
}

export function getStoredGeoStatus():
  | "granted"
  | "denied"
  | "skipped"
  | null {
  const value = localStorage.getItem(GEO_STATUS_KEY);
  if (value === "granted" || value === "denied" || value === "skipped") {
    return value;
  }
  return null;
}

export function setStoredGeoStatus(
  status: "granted" | "denied" | "skipped",
) {
  localStorage.setItem(GEO_STATUS_KEY, status);
}

export function dismissGeoBannerForSession() {
  sessionStorage.setItem(GEO_BANNER_DISMISSED_KEY, "1");
}

export function isGeoBannerDismissedForSession() {
  return sessionStorage.getItem(GEO_BANNER_DISMISSED_KEY) === "1";
}

export async function getGeolocationPermissionState(): Promise<GeoPermissionState> {
  if (!navigator.geolocation) {
    return "unsupported";
  }

  if (!navigator.permissions?.query) {
    return "prompt";
  }

  try {
    const result = await navigator.permissions.query({
      name: "geolocation",
    });

    if (
      result.state === "granted" ||
      result.state === "prompt" ||
      result.state === "denied"
    ) {
      return result.state;
    }
  } catch {
    // Permissions API may fail on some browsers.
  }

  return "prompt";
}

export function getCurrentCoordinates(input?: {
  maximumAge?: number;
  timeout?: number;
}): Promise<GeoCoordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("GEOLOCATION_UNSUPPORTED"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: input?.timeout ?? 7000,
        maximumAge: input?.maximumAge ?? 1000 * 60 * 15,
      },
    );
  });
}

export function shouldShowGeoBanner(result: SyncLocationResult) {
  if (result.status === "denied" || result.status === "skipped") {
    return !isGeoBannerDismissedForSession();
  }

  return false;
}
