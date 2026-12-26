import { FACILITY_TYPES, type Facility, type FacilityRepository, type FacilitySearchArea } from "@map-apps/park-core";

export const SEARCH_DEBOUNCE_MS = 400;
const types = FACILITY_TYPES.map(type => type.id);

export interface FacilitySearchState {
  status: "idle" | "moving" | "limited" | "loading" | "ready" | "error";
  facilities: readonly Facility[];
  message?: string;
}

type SearchTarget = FacilitySearchArea | "moving" | null;

function searchKey(target: SearchTarget): string {
  if (target && target !== "moving" && target.kind === "viewport") {
    const { south, north, longitudeRanges } = target.bounds;
    return [south, north, ...longitudeRanges.flatMap(({ west, east }) => [west, east])]
      .map(value => value.toFixed(8)).join(",");
  }
  return JSON.stringify(target);
}

export function createFacilitySearch(repository: FacilityRepository | undefined, publish: (result: FacilitySearchState) => void, debounceMs = SEARCH_DEBOUNCE_MS) {
  let active: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let target: SearchTarget | undefined;
  let key: string | undefined;
  let completed: { key: string; facilities: readonly Facility[] } | undefined;

  function cancel() {
    clearTimeout(timer);
    active?.abort();
    active = undefined;
    key = undefined;
  }

  function search(next: SearchTarget, force = false) {
    const nextKey = searchKey(next);
    if (!force && nextKey === key) return;
    cancel();
    target = next;
    key = nextKey;
    if (next === "moving") {
      publish({ status: "moving", facilities: completed?.facilities ?? [] });
      return;
    }
    if (!next) {
      publish({ status: "limited", facilities: [] });
      return;
    }
    if (!force && completed?.key === nextKey) {
      publish({ status: "ready", facilities: completed.facilities });
      return;
    }
    if (!repository) {
      publish({ status: "error", facilities: [], message: "시설 데이터 연결 설정을 확인해 주세요." });
      return;
    }
    publish({ status: "loading", facilities: completed?.facilities ?? [] });
    const request = new AbortController();
    active = request;
    async function run(repo: FacilityRepository, area: FacilitySearchArea) {
      try {
        const facilities = area.kind === "viewport"
          ? await repo.searchViewport(area.bounds, types, request.signal)
          : (await repo.searchNearby({ center: area.center, radiusMeters: area.radiusMeters, types }, undefined, request.signal)).facilities;
        if (request.signal.aborted) return;
        completed = { key: nextKey, facilities };
        publish({ status: "ready", facilities });
      } catch (error) {
        if (request.signal.aborted) return;
        const message = error instanceof Error && error.message.startsWith("시설이 너무 많습니다")
          ? error.message : "시설을 불러오지 못했습니다. 다시 시도해 주세요.";
        publish({ status: "error", facilities: [], message });
      }
    }
    timer = setTimeout(() => void run(repository, next), next.kind === "viewport" ? debounceMs : 0);
  }

  return { search, cancel, retry() { if (target) search(target, true); } };
}
