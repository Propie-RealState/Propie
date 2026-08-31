import {
  getCurrentCoordinates,
  getGeolocationPermissionState,
  hasAccessToken,
  hasGeoPromptShown,
  setStoredGeoStatus,
  type GeoCoordinates,
  type SyncLocationResult,
} from "../../../../lib/location-preferences";
import { updateNotificationPreferences } from "./notifications.service";

export const LOCATION_PREFERENCES_CHANGED_EVENT = "location-preferences:changed";

let syncInFlight: Promise<SyncLocationResult> | null = null;

export async function persistNotificationLocation(
  coordinates: GeoCoordinates,
) {
  if (!hasAccessToken()) {
    return null;
  }

  const preferences = await updateNotificationPreferences({
    latitude: coordinates.lat,
    longitude: coordinates.lng,
    nearbyEnabled: true,
  });

  setStoredGeoStatus("granted");
  window.dispatchEvent(new Event(LOCATION_PREFERENCES_CHANGED_EVENT));

  return preferences;
}

export async function requestAndPersistLocation(): Promise<SyncLocationResult> {
  if (!hasAccessToken()) {
    return { status: "not_authenticated" };
  }

  if (!navigator.geolocation) {
    return { status: "unsupported" };
  }

  try {
    const coordinates = await getCurrentCoordinates({
      maximumAge: 0,
    });
    await persistNotificationLocation(coordinates);
    return { status: "persisted", coordinates };
  } catch {
    const permission = await getGeolocationPermissionState();

    if (permission === "denied") {
      setStoredGeoStatus("denied");
      return { status: "denied" };
    }

    return { status: "error" };
  }
}

export async function syncNotificationLocationOnAuth(): Promise<SyncLocationResult> {
  if (!hasAccessToken()) {
    return { status: "not_authenticated" };
  }

  if (syncInFlight) {
    return syncInFlight;
  }

  syncInFlight = (async () => {
    const permission = await getGeolocationPermissionState();

    if (permission === "unsupported") {
      return { status: "unsupported" };
    }

    // First authenticated session: always show our explainer first,
    // even if the browser already granted geolocation (e.g. from /mapa).
    if (!hasGeoPromptShown()) {
      return { status: "prompt_needed" };
    }

    if (permission === "granted") {
      try {
        const coordinates = await getCurrentCoordinates({
          maximumAge: 1000 * 60 * 15,
        });
        await persistNotificationLocation(coordinates);
        return { status: "persisted", coordinates };
      } catch {
        return { status: "error" };
      }
    }

    if (permission === "denied") {
      setStoredGeoStatus("denied");
      return { status: "denied" };
    }

    return { status: "skipped" };
  })();

  try {
    return await syncInFlight;
  } finally {
    syncInFlight = null;
  }
}
