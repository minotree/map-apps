import { ParkApp } from "@map-apps/park-ui";
import { useMemo } from "react";
import { createBrowserLocationProvider } from "./adapters/browserLocationProvider";
import { createBrowserParkPreferences } from "./adapters/browserParkPreferences";
import { createClient } from "@supabase/supabase-js";
import { createFacilityRepository } from "@map-apps/park-data";

// 모듈에서 한 번 조립해 StrictMode의 반복 렌더가 클라이언트를 중복 생성하지 않게 한다.
const facilityRepository = (() => {
  const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return undefined;
  try {
    return createFacilityRepository(createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }));
  } catch { return undefined; }
})();
const preferencesStore = createBrowserParkPreferences();
const copyAddress = (address: string) => navigator.clipboard.writeText(address);

export default function App() {
  const locationProvider = useMemo(() => createBrowserLocationProvider(), []);
  return <ParkApp vworldApiKey={import.meta.env.VITE_VWORLD_API_KEY} locationProvider={locationProvider}
    facilityRepository={facilityRepository} preferencesStore={preferencesStore} copyAddress={copyAddress}
    navigationEnvironment={{
      appName: window.location.origin,
      platform: /Android/i.test(navigator.userAgent) ? "android"
        : /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "ios" : "desktop",
    }} />;
}
