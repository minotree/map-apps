import type { Facility } from "@map-apps/park-core";

export const FACILITY_SOURCE_LABELS = {
  parks: "공원 공공데이터",
  public_restrooms: "공중화장실 공공데이터",
  bike_storage: "자전거 보관소 공공데이터",
  public_bike_stations: "공공자전거 대여소 기준정보",
  bike_stations_live: "대전 타슈 수집 데이터 (실시간 제공 아님)",
} as const;

const PROVIDER_LABELS: Readonly<Record<string, string>> = {
  seoul_ddareungi: "서울 따릉이",
  daejeon_tashu: "대전 타슈",
  sejong_eoulling: "세종 어울링",
  national_standard: "전국 공공자전거 표준데이터",
};

/** 수량·수집 시각은 최신 사용자 정책에 따라 상세 화면에서 사용하지 않는다. */
export function getFacilityDetailItems(facility: Facility): readonly { label: string; value: string }[] {
  const items = [
    { label: "도로명주소", value: facility.roadAddress },
    { label: "지번주소", value: facility.lotAddress },
    { label: "운영기관", value: facility.managingAgency },
    { label: "운영시간", value: facility.openingHours },
    { label: "제공자", value: facility.provider ? PROVIDER_LABELS[facility.provider] ?? null : null },
  ];
  return [...items.flatMap(item => item.value === null ? [] : [{ label: item.label, value: item.value }]), ...facility.amenities];
}
