import type { Coordinates, FacilityType } from "./index.ts";
import type { Facility } from "./facility.ts";

export const EARTH_RADIUS_METERS = 6_371_008.8;
export interface FacilitySearchRequest {
  readonly center: Coordinates;
  readonly radiusMeters: number;
  readonly types: readonly FacilityType[];
}
export interface NearbyFacility extends Facility { readonly distanceMeters: number; }
export interface FacilitySearchResult { readonly facilities: readonly NearbyFacility[]; }
export interface FacilityRepository {
  searchNearby(query: FacilitySearchRequest, isCancelled?: () => boolean): Promise<FacilitySearchResult>;
}
export interface SearchBounds {
  south: number; north: number;
  longitudeRanges: readonly { west: number; east: number }[];
}

export function validateSearch(query: FacilitySearchRequest): void {
  const { latitude, longitude } = query.center;
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
    || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
    || !Number.isFinite(query.radiusMeters) || query.radiusMeters <= 0 || query.radiusMeters > 20_000
    || query.types.some(type => !["park", "toilet", "bicycle-parking", "public-bicycle"].includes(type))) {
    throw new Error("검색 조건이 올바르지 않습니다.");
  }
}

/** 지구 평균 반경을 사용한 대권 거리. 투영 평면상의 거리를 사용하지 않는다. */
export function distanceMeters(a: Coordinates, b: Coordinates): number {
  const radians = Math.PI / 180;
  const latitudeDelta = (b.latitude - a.latitude) * radians;
  const longitudeDelta = (b.longitude - a.longitude) * radians;
  const h = Math.sin(latitudeDelta / 2) ** 2 + Math.cos(a.latitude * radians) * Math.cos(b.latitude * radians) * Math.sin(longitudeDelta / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}

/** 검색 원을 포함하는 경계. 날짜 변경선을 넘으면 경도 구간을 나눈다. */
export function searchBounds(query: FacilitySearchRequest): SearchBounds {
  validateSearch(query);
  const radians = Math.PI / 180, degrees = 180 / Math.PI;
  const angular = query.radiusMeters / EARTH_RADIUS_METERS;
  const latitude = query.center.latitude * radians;
  const south = Math.max(-90, (latitude - angular) * degrees);
  const north = Math.min(90, (latitude + angular) * degrees);
  if (south <= -90 || north >= 90) return { south, north, longitudeRanges: [{ west: -180, east: 180 }] };
  const delta = Math.asin(Math.min(1, Math.sin(angular) / Math.cos(latitude))) * degrees;
  const west = query.center.longitude - delta, east = query.center.longitude + delta;
  const longitudeRanges = west < -180 ? [{ west: west + 360, east: 180 }, { west: -180, east }]
    : east > 180 ? [{ west, east: 180 }, { west: -180, east: east - 360 }] : [{ west, east }];
  return { south, north, longitudeRanges };
}
