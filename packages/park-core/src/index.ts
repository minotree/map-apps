/** WGS84 경위도(도 단위). */
export interface Coordinates {
  readonly longitude: number;
  readonly latitude: number;
}

export const DEFAULT_SEARCH_RADIUS_METERS = 2_000;

export const FACILITY_TYPES = [
  { id: "park", label: "공원" },
  { id: "toilet", label: "화장실" },
  { id: "bicycle-parking", label: "자전거 보관소" },
  { id: "public-bicycle", label: "공공자전거" },
] as const;

export type FacilityType = (typeof FACILITY_TYPES)[number]["id"];
export { formatFacilityPhone } from "./phone.ts";
export { MAX_WAYPOINTS, routeRequest, parseRouteResult, destinationMapLinks, kakaoRouteLink, naverRouteLink, RoutingError, ROUTING_ERRORS,
  type RoutePlan, type RoutePoint, type RouteProfile, type RouteRequest, type RouteResult, type RoutingClient, type RoutingErrorCode } from "./routing.ts";
export { distanceMeters, searchBounds, validateSearch, type FacilitySearchRequest, type FacilitySearchResult, type FacilityRepository, type NearbyFacility } from "./search.ts";
export { viewportSearchBounds, sortFacilities, type SearchBounds, type FacilitySearchArea, type DisplayFacility } from "./search.ts";

export interface ParkMapView {
  readonly center: Coordinates;
  readonly zoom: number;
}

export interface ParkPreferences {
  readonly view?: ParkMapView;
  readonly types?: readonly FacilityType[];
  readonly noticeVersion?: number;
}

export interface ParkPreferencesStore {
  load(): ParkPreferences;
  save(preferences: ParkPreferences): void;
}

export {
  LOCATION_INFORMATION_NOTICE, LOCATION_INFORMATION_NOTICE_VERSION, ESTIMATED_RESTROOM_NOTICE, ESTIMATED_RESTROOM_STATUSES,
  needsEstimatedLocationNotice, type Facility, type FacilityTable,
} from "./facility.ts";

export interface LocationPosition {
  readonly coordinates: Coordinates;
  /** 플랫폼이 보고한 수평 정확도(미터). 보장된 경계가 아니다. */
  readonly accuracyMeters: number;
  readonly timestamp: number;
}

export type LocationErrorCode =
  | "permission-denied" | "unavailable" | "timeout" | "unsupported" | "insecure-context";

export class LocationError extends Error {
  readonly code: LocationErrorCode;
  constructor(code: LocationErrorCode) {
    super(code);
    this.name = "LocationError";
    this.code = code;
  }
}

export type LocationState =
  | { status: "idle" | "loading" }
  | { status: "ready"; position: LocationPosition }
  | { status: "error"; code: LocationErrorCode };

export function isValidLocation(position: LocationPosition): boolean {
  const { longitude, latitude } = position.coordinates;
  return Number.isFinite(longitude) && longitude >= -180 && longitude <= 180
    && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
    && Number.isFinite(position.accuracyMeters) && position.accuracyMeters >= 0
    && Number.isFinite(position.timestamp) && position.timestamp >= 0;
}

/** 플랫폼 어댑터 계약. 조회 실패는 LocationError로 거부한다. */
export interface LocationProvider {
  getCurrentPosition(): Promise<LocationPosition>;
  /** 오류 후에도 호출자는 반환된 종료 함수를 호출한다. 종료는 여러 번 호출해도 안전해야 한다. */
  watchPosition(
    onPosition: (position: LocationPosition) => void,
    onError: (error: LocationError) => void,
  ): () => void;
}
