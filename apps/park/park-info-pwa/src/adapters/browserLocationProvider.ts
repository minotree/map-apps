import {
  isValidLocation, LocationError,
  type LocationPosition, type LocationProvider,
} from "@map-apps/park-core";

const options: PositionOptions = { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 };

function convert(position: GeolocationPosition): LocationPosition {
  const result = {
    coordinates: { longitude: position.coords.longitude, latitude: position.coords.latitude },
    accuracyMeters: position.coords.accuracy,
    timestamp: position.timestamp,
  };
  if (!isValidLocation(result)) throw new LocationError("unavailable");
  return result;
}

/** 생성만으로 권한을 요청하지 않는다. 위치는 메모리에서만 사용한다. */
export function createBrowserLocationProvider(): LocationProvider {
  let denied = false;
  function check() {
    if (!globalThis.isSecureContext) throw new LocationError("insecure-context");
    if (!navigator.geolocation) throw new LocationError("unsupported");
  }
  function convertError(error: GeolocationPositionError): LocationError {
    if (error.code === 1) denied = true;
    return new LocationError(error.code === 1 ? "permission-denied" : error.code === 3 ? "timeout" : "unavailable");
  }
  async function checkPermission() {
    check();
    // 상태 조회는 프롬프트를 띄우지 않는다. 거부 후에는 설정에서 허용된 경우에만 재개한다.
    try {
      const permission = await navigator.permissions.query({ name: "geolocation" });
      if (permission.state === "granted") denied = false;
      if (permission.state === "denied") denied = true;
    } catch { /* Permissions API 미지원 시 Geolocation 오류와 이전 거부 상태를 사용한다. */ }
    if (denied) throw new LocationError("permission-denied");
  }
  return {
    async getCurrentPosition() {
      await checkPermission();
      return new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          position => { try { resolve(convert(position)); } catch (error) { reject(error); } },
          error => reject(convertError(error)), options,
        );
      });
    },
    watchPosition(onPosition, onError) {
      let active = true;
      let id: number | undefined;
      const stop = () => {
        active = false;
        if (id !== undefined) { navigator.geolocation.clearWatch(id); id = undefined; }
      };
      void checkPermission().then(() => {
        if (!active) return;
        id = navigator.geolocation.watchPosition(
          position => {
            if (!active) return;
            try { onPosition(convert(position)); }
            catch { stop(); onError(new LocationError("unavailable")); }
          },
          error => {
            if (!active) return;
            const normalized = convertError(error);
            stop();
            onError(normalized);
          }, options,
        );
        if (!active && id !== undefined) { navigator.geolocation.clearWatch(id); id = undefined; }
      }).catch(error => {
        if (!active) return;
        stop();
        onError(error instanceof LocationError ? error : new LocationError("unavailable"));
      });
      return stop;
    },
  };
}
