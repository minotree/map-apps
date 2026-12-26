import { useEffect, useRef, useState } from "react";
import { FACILITY_TYPES, type FacilityRepository, type LocationPosition, type NearbyFacility } from "@map-apps/park-core";

export function useNearbyFacilities(repository: FacilityRepository | undefined, position: LocationPosition | null, radiusMeters: number) {
  const [result, setResult] = useState<{ status: "idle" | "loading" | "ready" | "error"; facilities: readonly NearbyFacility[]; message?: string }>({ status: "idle", facilities: [] });
  const [retry, setRetry] = useState(0);
  const latest = useRef(position);
  latest.current = position;
  const trigger = useRef<() => void>(() => {});

  useEffect(() => {
    let cancelled = false, running = false, queued = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setResult({ status: "idle", facilities: [] });
    function schedule() {
      if (cancelled) return;
      if (running) { queued = true; return; }
      clearTimeout(timer);
      timer = setTimeout(() => void run(), 400);
    }
    async function run() {
      const fix = latest.current;
      if (!fix) { setResult({ status: "idle", facilities: [] }); return; }
      if (!repository) { setResult({ status: "error", facilities: [], message: "시설 데이터 연결 설정을 확인해 주세요." }); return; }
      running = true;
      queued = false;
      setResult(current => ({ ...current, status: "loading" }));
      try {
        const response = await repository.searchNearby({ center: fix.coordinates, radiusMeters, types: FACILITY_TYPES.map(type => type.id) }, () => cancelled || latest.current === null);
        if (!cancelled && latest.current) setResult({ status: "ready", facilities: response.facilities });
      } catch (error) {
        if (!cancelled && latest.current) setResult({ status: "error", facilities: [], message: error instanceof Error && error.message.startsWith("시설이 너무 많습니다") ? error.message : "시설을 불러오지 못했습니다. 다시 시도해 주세요." });
      } finally {
        running = false;
        if (queued && !cancelled) schedule();
      }
    }
    trigger.current = schedule;
    schedule();
    return () => { cancelled = true; clearTimeout(timer); trigger.current = () => {}; };
  }, [repository, radiusMeters, retry]);

  useEffect(() => {
    if (!position) setResult({ status: "idle", facilities: [] });
    trigger.current();
  }, [position?.coordinates.latitude, position?.coordinates.longitude]);
  return { ...result, retry: () => setRetry(value => value + 1) };
}
