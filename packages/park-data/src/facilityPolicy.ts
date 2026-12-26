import type { Facility, FacilityTable, FacilityType } from "@map-apps/park-core";

export const PUBLIC_BICYCLE_PROVIDERS = ["seoul_ddareungi", "sejong_eoulling", "national_standard"] as const;
export const TASHU_PROVIDER = "daejeon_tashu";

/** 향후 SELECT 어댑터에서 사용할 컬럼. 원본 상태와 중복 검토 정보를 보존한다. */
export const FACILITY_SELECT_COLUMNS: Record<FacilityTable, string> = {
  parks: "id,park_name,latitude,longitude,data_status,location,road_address,lot_address,park_type,park_area,managing_agency,phone,source_date,provider_name,exercise_facilities,play_facilities,convenience_facilities,educational_facilities,other_facilities",
  public_restrooms: "local_gov_code,management_id,restroom_name,category_name,latitude,longitude,coordinate_match_status,matched_entrance_count,coordinate_source,road_address,lot_address,opening_hours,opening_hours_detail,managing_agency,phone_number,data_reference_date,diaper_changing_table_available,emergency_bell_installed,male_disabled_toilet_count,female_disabled_toilet_count",
  bike_storage: "id,storage_name,latitude,longitude,data_status,location,road_address,lot_address,capacity,installation_type,canopy_yn,air_pump_yn,repair_stand_yn,managing_agency,managing_phone,source_date",
  public_bike_stations: "source_key,provider,station_id,station_name,latitude,longitude,address,district,source_status,coordinate_status,source_date,location_verified_5m,matched_source_key,match_method,same_coordinate_other_records,duplicate_review,merged_source_keys,merged_record_count,dedup_status",
  bike_stations_live: "provider,station_id,station_name,latitude,longitude,parking_count,source_status,source_updated_at,fetched_at,coordinate_status,address,district",
};

const text = (value: unknown): string | null => typeof value === "string" && value.trim() ? value : null;
const number = (value: unknown): number | null => typeof value === "number" && Number.isFinite(value) ? value : null;
const identifier = (value: unknown): string | null => text(value) ?? (number(value) !== null ? String(value) : null);

/** 출처를 선택하고 지도 모델로 변환한다. 외부 연결·환경변수·DB 쓰기를 수행하지 않는다. */
export function mapFacilityRow(table: FacilityTable, row: Readonly<Record<string, unknown>>): Facility | null {
  const latitude = number(row.latitude), longitude = number(row.longitude);
  if (latitude === null || longitude === null || latitude === 0 || longitude === 0
    || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  const provider = text(row.provider);
  if (table === "public_bike_stations" && !PUBLIC_BICYCLE_PROVIDERS.some(value => value === provider)) return null;
  if (table === "bike_stations_live" && provider !== TASHU_PROVIDER) return null;
  if ((table === "parks" || table === "bike_storage") && (row.data_status !== "1차통과" || row.location == null)) return null;

  let type: FacilityType, name: string | null, originalId: string | null;
  switch (table) {
    case "parks": type = "park"; name = text(row.park_name); originalId = identifier(row.id); break;
    case "public_restrooms": {
      type = "toilet"; name = text(row.restroom_name);
      originalId = identifier(row.management_id);
      break;
    }
    case "bike_storage": type = "bicycle-parking"; name = text(row.storage_name); originalId = identifier(row.id); break;
    default:
      type = "public-bicycle"; name = text(row.station_name);
      originalId = table === "public_bike_stations" ? identifier(row.source_key) : identifier(row.station_id);
  }
  if (originalId === null || name === null) return null;
  const bicycle = table === "public_bike_stations" || table === "bike_stations_live";
  if (bicycle && identifier(row.station_id) === null) return null;
  return {
    id: JSON.stringify([table, provider, originalId]), type, name,
    coordinates: { latitude, longitude }, sourceTable: table, provider,
    roadAddress: text(row.road_address) ?? text(row.address), lotAddress: text(row.lot_address),
    managingAgency: text(row.managing_agency),
    openingHours: [...new Set([text(row.opening_hours)?.trim(), text(row.opening_hours_detail)?.trim()].filter(Boolean))].join(" · ") || null,
    parkType: table === "parks" ? text(row.park_type) : null,
    restroomCategory: table === "public_restrooms" ? text(row.category_name) : null,
    contactPhone: table === "public_restrooms" ? text(row.phone_number) : table === "bike_storage" ? text(row.managing_phone) : null,
    amenities: mapAmenities(row),
    stationId: bicycle ? identifier(row.station_id) : null,
    coordinateMatchStatus: text(row.coordinate_match_status), matchedEntranceCount: number(row.matched_entrance_count),
    coordinateStatus: text(row.coordinate_status), sourceStatus: text(row.source_status),
    parkingCount: table === "bike_stations_live" ? number(row.parking_count) : null,
    sourceUpdatedAt: table === "bike_stations_live" ? text(row.source_updated_at) : null,
    fetchedAt: table === "bike_stations_live" ? text(row.fetched_at) : null,
    sourceRecord: { ...row },
  };
}

function mapAmenities(row: Readonly<Record<string, unknown>>): { label: string; value: string }[] {
  const fields = [
    ["exercise_facilities", "운동시설"], ["play_facilities", "놀이시설"], ["convenience_facilities", "편의시설"],
    ["educational_facilities", "교양시설"], ["other_facilities", "기타시설"], ["capacity", "보관 가능 대수"],
    ["canopy_yn", "덮개"], ["air_pump_yn", "공기주입기"], ["repair_stand_yn", "수리대"],
    ["diaper_changing_table_available", "기저귀 교환대"], ["emergency_bell_installed", "비상벨"],
    ["male_disabled_toilet_count", "남성 장애인용 변기 수"], ["female_disabled_toilet_count", "여성 장애인용 변기 수"],
  ] as const;
  return fields.flatMap(([key, label]) => {
    const value = text(row[key]) ?? (number(row[key]) !== null ? String(row[key]) : null);
    return value === null ? [] : [{ label, value }];
  });
}

export function mapFacilityRows(table: FacilityTable, rows: readonly Readonly<Record<string, unknown>>[]): Facility[] {
  return rows.flatMap(row => { const facility = mapFacilityRow(table, row); return facility ? [facility] : []; });
}
