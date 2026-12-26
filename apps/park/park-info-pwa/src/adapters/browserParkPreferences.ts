import { FACILITY_TYPES, type FacilityType, type ParkPreferences, type ParkPreferencesStore } from "@map-apps/park-core";

export const PARK_PREFERENCES_KEY = "dongnekok:map-preferences";

/** The persisted center describes the map. No GPS fix, accuracy or timestamp is stored. */
export function createBrowserParkPreferences(getStorage = () => window.localStorage): ParkPreferencesStore {
  return {
    load() {
      try {
        const raw = getStorage().getItem(PARK_PREFERENCES_KEY);
        if (!raw) return {};
        const data = JSON.parse(raw) as ParkPreferences | null;
        if (!data || typeof data !== "object") return {};
        const center = data.view?.center, zoom = data.view?.zoom;
        const view = center && Number.isFinite(center.longitude) && Math.abs(center.longitude) <= 180
          && Number.isFinite(center.latitude) && Math.abs(center.latitude) <= 85.051129
          && typeof zoom === "number" && Number.isFinite(zoom) && zoom >= 0 && zoom <= 19
          ? { center: { longitude: center.longitude, latitude: center.latitude }, zoom } : undefined;
        const types = Array.isArray(data.types)
          ? [...new Set(data.types.filter((type): type is FacilityType => FACILITY_TYPES.some(entry => entry.id === type)))]
          : undefined;
        const noticeVersion = Number.isSafeInteger(data.noticeVersion) ? data.noticeVersion : undefined;
        return { view, types, noticeVersion };
      } catch {
        return {};
      }
    },
    save(preferences) {
      try {
        const { view, types, noticeVersion } = preferences;
        getStorage().setItem(PARK_PREFERENCES_KEY, JSON.stringify({ view, types, noticeVersion }));
      } catch {
        // Browsing and search still work without local storage.
      }
    },
  };
}
