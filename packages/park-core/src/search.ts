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
  searchNearby(query: FacilitySearchRequest, isCancelled?: () => boolean, signal?: AbortSignal): Promise<FacilitySearchResult>;
  searchViewport(bounds: SearchBounds, types: readonly FacilityType[], signal: AbortSignal): Promise<readonly Facility[]>;
}
export interface SearchBounds {
  south: number; north: number;
  longitudeRanges: readonly { west: number; east: number }[];
}

export const MAX_VIEWPORT_SIDE_METERS = 10_000;
export const MAX_VIEWPORT_AREA_SQUARE_METERS = 64_000_000;

/** Accepts geographic extents with unwrapped longitude and splits at the date line. */
export function viewportSearchBounds([west, south, east, north]: readonly number[]): SearchBounds | null {
  if (![west, south, east, north].every(Number.isFinite) || south < -90 || north > 90
    || north <= south || east <= west || east - west >= 180) return null;
  const radians = Math.PI / 180;
  const closestToEquator = Math.max(south, Math.min(north, 0));
  const width = EARTH_RADIUS_METERS * (east - west) * radians * Math.cos(closestToEquator * radians);
  const height = EARTH_RADIUS_METERS * (north - south) * radians;
  if (width > MAX_VIEWPORT_SIDE_METERS || height > MAX_VIEWPORT_SIDE_METERS
    || width * height > MAX_VIEWPORT_AREA_SQUARE_METERS) return null;
  const start = ((west + 180) % 360 + 360) % 360 - 180;
  const end = start + (east - west);
  return { south, north, longitudeRanges: end > 180
    ? [{ west: start, east: 180 }, { west: -180, east: end - 360 }]
    : [{ west: start, east: end }] };
}

export type FacilitySearchArea =
  | { kind: "radius"; center: Coordinates; radiusMeters: number }
  | { kind: "viewport"; bounds: SearchBounds };

export type DisplayFacility = Facility & { readonly distanceMeters: number | null };

export function sortFacilities(facilities: readonly Facility[], position: Coordinates | undefined): DisplayFacility[] {
  return facilities.map(facility => ({
    ...facility,
    distanceMeters: position ? distanceMeters(position, facility.coordinates) : null,
  })).sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0) || a.id.localeCompare(b.id));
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
