import { useCallback, useEffect, useRef, useState } from "react";
import {
  isValidLocation, LocationError,
  type LocationPosition, type LocationProvider, type LocationState,
} from "@map-apps/park-core";

export function useLocation(provider?: LocationProvider) {
  const [state, setState] = useState<LocationState>({ status: "idle" });
  const [position, setPosition] = useState<LocationPosition | null>(null);
  const [requestedPosition, setRequestedPosition] = useState<LocationPosition | null>(null);
  const generation = useRef(0);
  const stop = useRef<(() => void) | undefined>(undefined);
  const busy = useRef(false);

  useEffect(() => {
    setState({ status: "idle" });
    setPosition(null);
    setRequestedPosition(null);
    return () => {
      generation.current += 1;
      stop.current?.();
      stop.current = undefined;
      busy.current = false;
    };
  }, [provider]);

  const locate = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    const current = ++generation.current;
    stop.current?.();
    stop.current = undefined;
    setState({ status: "loading" });
    function fail(error: unknown) {
      if (current !== generation.current) return;
      generation.current += 1;
      stop.current?.();
      stop.current = undefined;
      busy.current = false;
      setPosition(null);
      setRequestedPosition(null);
      setState({ status: "error", code: error instanceof LocationError ? error.code : "unavailable" });
    }
    function receive(next: LocationPosition) {
      if (!isValidLocation(next)) throw new LocationError("unavailable");
      setPosition(next);
      setState({ status: "ready", position: next });
    }
    try {
      if (!provider) throw new LocationError("unsupported");
      const next = await provider.getCurrentPosition();
      if (current !== generation.current) return;
      receive(next);
      setRequestedPosition(next);
      busy.current = false;
      const cancel = provider.watchPosition(
        update => {
          if (current !== generation.current) return;
          try { receive(update); } catch (error) { fail(error); }
        }, fail,
      );
      // 동기 오류 콜백을 사용하는 플랫폼 어댑터도 안전하게 정리한다.
      if (current !== generation.current) cancel();
      else stop.current = cancel;
    } catch (error) { fail(error); }
  }, [provider]);

  return { state, position, requestedPosition, locate };
}
