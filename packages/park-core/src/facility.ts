import type { Coordinates, FacilityType } from "./index.ts";

export const LOCATION_INFORMATION_NOTICE = "동네콕에서 제공하는 시설 위치는 공공데이터 및 수집된 위치정보를 기반으로 합니다. 시설의 이전, 폐쇄 또는 위치정보 변경이 실시간으로 반영되지 않을 수 있으며, 실제 위치와 차이가 있을 수 있으니 이용 전에 확인해 주세요.";
export const LOCATION_INFORMATION_NOTICE_VERSION = 1;
export const ESTIMATED_RESTROOM_NOTICE = "해당 시설의 위치는 주소 및 주변 시설 정보를 바탕으로 추정한 좌표입니다. 실제 화장실 위치와 다소 차이가 있을 수 있습니다.";
export const ESTIMATED_RESTROOM_STATUSES = [
  "3차 주소형식 일치 후보(위치 미검증)",
  "4차 원본도로명 일치·출입구좌표 후보(위치 미검증)",
] as const;

export function needsEstimatedLocationNotice(status: string | null): boolean {
  return ESTIMATED_RESTROOM_STATUSES.some(value => value === status);
}

export type FacilityTable = "parks" | "public_restrooms" | "bike_storage" | "public_bike_stations" | "bike_stations_live";
export interface Facility {
  /** 테이블·제공자·원본 ID를 포함한다. station_id만으로 다른 출처와 연결하지 않는다. */
  readonly id: string;
  readonly type: FacilityType;
  readonly name: string;
  readonly coordinates: Coordinates;
  readonly sourceTable: FacilityTable;
  readonly roadAddress: string | null;
  readonly lotAddress: string | null;
  readonly managingAgency: string | null;
  readonly openingHours: string | null;
  readonly parkType?: string | null;
  readonly restroomCategory?: string | null;
  readonly contactPhone?: string | null;
  readonly amenities: readonly { label: string; value: string }[];
  readonly provider: string | null;
  readonly stationId: string | null;
  readonly coordinateMatchStatus: string | null;
  readonly matchedEntranceCount: number | null;
  readonly coordinateStatus: string | null;
  readonly sourceStatus: string | null;
  readonly parkingCount: number | null;
  readonly sourceUpdatedAt: string | null;
  readonly fetchedAt: string | null;
  /** 공개 SELECT 원본 필드를 보존하며 알 수 없는 상태를 임의로 바꾸지 않는다. */
  readonly sourceRecord: Readonly<Record<string, unknown>>;
}
