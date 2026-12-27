import type { Coordinates } from "./index.ts";

export const MAX_WAYPOINTS = 5;
export type RouteProfile = "foot-walking" | "cycling-regular";
export type RouteCoordinate = [longitude: number, latitude: number];
export interface RoutePoint { name: string; coordinates: Coordinates; }
export interface RoutePlan {
  profile: RouteProfile;
  start: RoutePoint | null;
  waypoints: readonly RoutePoint[];
  destination: RoutePoint;
}
export interface RouteRequest { profile: RouteProfile; coordinates: RouteCoordinate[]; }
interface RouteMetrics { distanceMeters: number; durationSeconds: number; }
export interface RouteResult extends RouteMetrics {
  geojson: {
    type: "FeatureCollection";
    features: { type: "Feature"; geometry: { type: "LineString"; coordinates: RouteCoordinate[] }; properties: null }[];
  };
  segments: RouteMetrics[];
  warnings: { code: number; message: string }[];
  source: { attribution: string; upstreamAttribution?: string };
}
export interface RoutingClient {
  directions(request: RouteRequest, signal: AbortSignal): Promise<RouteResult>;
}

export const ROUTING_ERRORS = {
  INVALID_COORDINATES: "연속된 지점은 서로 다르게 지정해 주세요.",
  RATE_LIMITED: "길찾기 요청 한도를 초과했습니다. 잠시 후 요청하거나 외부 지도를 이용해 주세요.",
  ORS_QUOTA_EXCEEDED: "길찾기 제공자의 호출 한도를 초과했습니다.",
  ROUTE_NOT_FOUND: "경로를 찾지 못했습니다. 지점을 바꾸거나 외부 지도를 이용해 주세요.",
  ORS_TIMEOUT: "경로 탐색 시간이 초과되었습니다.",
  CHALLENGE_REQUIRED: "보안 인증을 완료하지 못했습니다. 외부 지도를 이용하거나 다시 요청해 주세요.",
  CHALLENGE_UNAVAILABLE: "보안 인증을 사용할 수 없습니다.",
  ORS_UNAVAILABLE: "길찾기 제공자의 응답을 사용할 수 없습니다.",
  ROUTING_UNAVAILABLE: "길찾기 서버를 사용할 수 없습니다.",
  NETWORK_ERROR: "네트워크 연결을 확인해 주세요.",
} as const;
export type RoutingErrorCode = keyof typeof ROUTING_ERRORS;
export class RoutingError extends Error {
  readonly code: RoutingErrorCode;
  constructor(code: RoutingErrorCode) {
    super(ROUTING_ERRORS[code]);
    this.code = code;
  }
}

function isCoordinate(value: unknown): value is RouteCoordinate {
  return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)
    && Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90;
}

export function routeRequest(plan: RoutePlan): RouteRequest | null {
  if (!plan.start || plan.waypoints.length > MAX_WAYPOINTS) return null;
  const coordinates = [plan.start, ...plan.waypoints, plan.destination].map(({ coordinates }) =>
    [coordinates.longitude, coordinates.latitude] as RouteCoordinate);
  if (!coordinates.every(isCoordinate) || coordinates.some(([x, y], i) => i > 0
    && x === coordinates[i - 1][0] && y === coordinates[i - 1][1])) return null;
  return { profile: plan.profile, coordinates };
}

const object = (value: unknown) => typeof value === "object" && value !== null && !Array.isArray(value)
  ? value as Record<string, unknown> : undefined;
const metric = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

export function parseRouteResult(value: unknown, segmentCount: number): RouteResult | null {
  const data = object(value), geo = object(data?.geojson), source = object(data?.source);
  if (!metric(data?.distanceMeters) || !metric(data?.durationSeconds) || geo?.type !== "FeatureCollection"
    || !Array.isArray(geo.features) || !geo.features.length || typeof source?.attribution !== "string" || !source.attribution.trim()
    || !Array.isArray(data.segments) || data.segments.length !== segmentCount || !Array.isArray(data.warnings)) return null;
  const features: RouteResult["geojson"]["features"] = [];
  for (const raw of geo.features) {
    const feature = object(raw), geometry = object(feature?.geometry);
    if (feature?.type !== "Feature" || geometry?.type !== "LineString" || !Array.isArray(geometry.coordinates)
      || geometry.coordinates.length < 2 || !geometry.coordinates.every(isCoordinate)) return null;
    features.push({ type: "Feature", geometry: { type: "LineString", coordinates: geometry.coordinates }, properties: null });
  }
  const segments: RouteMetrics[] = [];
  for (const raw of data.segments) {
    const item = object(raw);
    if (!metric(item?.distanceMeters) || !metric(item?.durationSeconds)) return null;
    segments.push({ distanceMeters: item.distanceMeters, durationSeconds: item.durationSeconds });
  }
  return {
    geojson: { type: "FeatureCollection", features }, distanceMeters: data.distanceMeters, durationSeconds: data.durationSeconds,
    segments, warnings: data.warnings.flatMap(raw => {
      const item = object(raw);
      return typeof item?.code === "number" && typeof item.message === "string" ? [{ code: item.code, message: item.message }] : [];
    }),
    source: { attribution: source.attribution, upstreamAttribution: typeof source.upstreamAttribution === "string" ? source.upstreamAttribution : undefined },
  };
}

function androidMapIntent(path: string, scheme: string, packageName: string, webUrl: string) {
  return `intent://${path}#Intent;scheme=${scheme};package=${packageName};S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;
}

export function destinationMapLinks(
  destination: RoutePoint & { roadAddress?: string | null },
  appName?: string,
  platform?: "android" | "ios" | "desktop",
) {
  const { longitude, latitude } = destination.coordinates;
  const address = destination.roadAddress?.trim();
  const name = destination.name.trim() || address || "";
  const search = [address, name === address ? null : name].filter(Boolean).join(" ");
  const hasCoordinates = isCoordinate([longitude, latitude]);
  if (!search && !hasCoordinates) return null;

  const query = encodeURIComponent(search);
  const kakaoSearch = search ? `https://map.kakao.com/link/search/${query}` : null;
  const naverWeb = search ? `https://map.naver.com/p/search/${query}` : "https://map.naver.com/";
  const coords = `${latitude},${longitude}`;
  const kakaoMobileWeb = hasCoordinates ? `https://m.map.kakao.com/scheme/look?p=${coords}` : null;
  const naverPlace = appName && hasCoordinates && latitude >= 31.43 && latitude <= 44.35 && longitude >= 122.37 && longitude <= 132
    ? `place?${new URLSearchParams({ lat: String(latitude), lng: String(longitude), name, appname: appName })}`
    : null;
  return {
    kakao: hasCoordinates && name ? `https://map.kakao.com/link/to/${encodeURIComponent(name)},${coords}` : kakaoMobileWeb ?? kakaoSearch,
    kakaoApp: platform === "android" && kakaoMobileWeb
      ? androidMapIntent(`look?p=${coords}`, "kakaomap", "net.daum.android.map", kakaoMobileWeb)
      : null,
    kakaoMobileWeb,
    kakaoSearch,
    naverApp: naverPlace
      ? platform === "android" ? androidMapIntent(naverPlace, "nmap", "com.nhn.android.nmap", naverWeb) : `nmap://${naverPlace}`
      : null,
    naverWeb,
  };
}

export function kakaoRouteLink(plan: RoutePlan): string | null {
  if (!plan.start || !routeRequest(plan)) return null;
  const points = [plan.start, ...plan.waypoints, plan.destination];
  const mode = plan.profile === "foot-walking" ? "walk" : "bicycle";
  return `https://map.kakao.com/link/by/${mode}/` + points.map(({ name, coordinates }) =>
    `${encodeURIComponent(name)},${coordinates.latitude},${coordinates.longitude}`).join("/");
}

export function naverRouteLink(plan: RoutePlan, appName: string): string | null {
  if (!plan.start || !routeRequest(plan) || !appName) return null;
  const points = [plan.start, ...plan.waypoints, plan.destination];
  if (points.some(({ coordinates: { latitude, longitude } }) =>
    latitude < 31.43 || latitude > 44.35 || longitude < 122.37 || longitude > 132)) return null;
  const query = new URLSearchParams({ appname: appName });
  points.forEach(({ name, coordinates }, index) => {
    const prefix = index === 0 ? "s" : index === points.length - 1 ? "d" : `v${index}`;
    query.set(`${prefix}lat`, String(coordinates.latitude));
    query.set(`${prefix}lng`, String(coordinates.longitude));
    query.set(`${prefix}name`, name);
  });
  return `nmap://route/${plan.profile === "foot-walking" ? "walk" : "bicycle"}?${query}`;
}
