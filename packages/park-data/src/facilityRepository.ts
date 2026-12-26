import type { SupabaseClient } from "@supabase/supabase-js";
import {
  distanceMeters, searchBounds, viewportSearchBounds,
  type Facility, type FacilityRepository, type FacilityTable, type FacilityType, type NearbyFacility, type SearchBounds,
} from "@map-apps/park-core";
import { FACILITY_SELECT_COLUMNS, mapFacilityRow, PUBLIC_BICYCLE_PROVIDERS } from "./facilityPolicy.ts";

const TABLES = [
  { table: "parks", type: "park", order: ["id"] },
  { table: "public_restrooms", type: "toilet", order: ["management_id"] },
  { table: "bike_storage", type: "bicycle-parking", order: ["id"] },
  { table: "public_bike_stations", type: "public-bicycle", order: ["source_key"] },
  { table: "bike_stations_live", type: "public-bicycle", order: ["provider", "station_id"] },
] as const;

export class FacilityQueryError extends Error {
  readonly reason: "query-failed" | "too-many" | "cancelled";
  readonly table?: FacilityTable;
  constructor(reason: "query-failed" | "too-many" | "cancelled", table?: FacilityTable) {
    super(reason === "too-many" ? "시설이 너무 많습니다. 지도를 확대해 주세요." : "시설 정보를 불러오지 못했습니다.");
    this.reason = reason;
    this.table = table;
  }
}

/** 공개 SELECT만 사용. 클라이언트·인증 설정은 각 호스트가 주입한다. */
export function createFacilityRepository(client: SupabaseClient, options: { pageSize?: number; maxPages?: number } = {}): FacilityRepository {
  const pageSize = options.pageSize ?? 250, maxPages = options.maxPages ?? 20;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 1000 || !Number.isInteger(maxPages) || maxPages < 1 || maxPages > 40) throw new Error("잘못된 페이지 설정입니다.");
  async function read(bounds: SearchBounds, types: readonly FacilityType[], isCancelled: () => boolean, signal?: AbortSignal) {
    const results = new Map<string, Facility>();
    function check() { if (isCancelled()) throw new FacilityQueryError("cancelled"); }
    // 테이블을 순서대로 읽고 취소 시 다음 요청을 보내지 않는다.
    for (const config of TABLES) {
      if (!types.includes(config.type)) continue;
      for (const longitude of bounds.longitudeRanges) {
        let complete = false;
        for (let page = 0; page < maxPages; page++) {
          check();
          let query = client.from(config.table).select(FACILITY_SELECT_COLUMNS[config.table])
            .gte("latitude", bounds.south).lte("latitude", bounds.north)
            .gte("longitude", longitude.west).lte("longitude", longitude.east);
          if (config.table === "parks" || config.table === "bike_storage") query = query.eq("data_status", "1차통과").not("location", "is", null);
          if (config.table === "public_bike_stations") query = query.in("provider", [...PUBLIC_BICYCLE_PROVIDERS]);
          if (config.table === "bike_stations_live") query = query.eq("provider", "daejeon_tashu");
          for (const key of config.order) query = query.order(key, { ascending: true });
          const controller = new AbortController();
          const abort = () => controller.abort();
          const timeout = setTimeout(abort, 15_000);
          signal?.addEventListener("abort", abort, { once: true });
          const { data, error } = await Promise.resolve(query
            .range(page * pageSize, (page + 1) * pageSize - 1)
            .abortSignal(controller.signal)).finally(() => {
              clearTimeout(timeout);
              signal?.removeEventListener("abort", abort);
            });
          check();
          if (error || !Array.isArray(data)) throw new FacilityQueryError("query-failed", config.table);
          for (const candidate of data) {
            const row: unknown = candidate;
            if (!isRow(row)) throw new FacilityQueryError("query-failed", config.table);
            const facility = mapFacilityRow(config.table, row);
            if (!facility) continue;
            const { latitude, longitude: lng } = facility.coordinates;
            if (latitude >= bounds.south && latitude <= bounds.north && lng >= longitude.west && lng <= longitude.east) {
              results.set(facility.id, facility);
            }
          }
          if (data.length < pageSize) { complete = true; break; }
        }
        if (!complete) throw new FacilityQueryError("too-many", config.table);
      }
    }
    check();
    return [...results.values()];
  }

  return {
    async searchNearby(request, isCancelled = () => false, signal) {
      const facilities = await read(searchBounds(request), request.types, () => isCancelled() || !!signal?.aborted, signal);
      const nearby: NearbyFacility[] = facilities.map(facility => ({
        ...facility, distanceMeters: distanceMeters(request.center, facility.coordinates),
      })).filter(facility => facility.distanceMeters <= request.radiusMeters);
      return { facilities: nearby.sort((a, b) => a.distanceMeters - b.distanceMeters || a.id.localeCompare(b.id)) };
    },
    async searchViewport(bounds, types, signal) {
      const ranges = bounds.longitudeRanges;
      const first = ranges[0], last = ranges.at(-1);
      if (!first || !last || ranges.length > 2 || ranges.some(({ west, east }) =>
        west < -180 || east > 180 || east <= west || !Number.isFinite(west) || !Number.isFinite(east))
        || (ranges.length === 2 && (first.east !== 180 || last.west !== -180))
        || !viewportSearchBounds([first.west, bounds.south, last.east + (ranges.length === 2 ? 360 : 0), bounds.north])) {
        throw new Error("지도 검색 범위가 올바르지 않습니다.");
      }
      return read(bounds, types, () => signal.aborted, signal);
    },
  };
}

function isRow(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
