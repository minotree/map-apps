import type { Facility } from "@map-apps/park-core";

export const FACILITY_SOURCE_LABELS = {
  parks: "공원 공공데이터",
  public_restrooms: "공중화장실 공공데이터",
  bike_storage: "자전거 보관소 공공데이터",
  public_bike_stations: "공공자전거 대여소 기준정보",
  bike_stations_live: "공공자전거 대여소 수집 데이터 (실시간 제공 아님)",
} as const;

const PROVIDER_LABELS: Readonly<Record<string, string>> = {
  seoul_ddareungi: "서울 따릉이",
  daejeon_tashu: "대전 타슈",
  sejong_eoulling: "세종 어울링",
  national_standard: "전국 공공자전거 표준데이터",
};

const amenityLabels = {
  park: ["운동시설", "놀이시설", "편의시설", "교양시설", "기타시설"],
  toilet: ["남성 장애인용 변기 수", "여성 장애인용 변기 수", "기저귀 교환대", "비상벨"],
  "bicycle-parking": ["보관 가능 대수", "덮개", "공기주입기", "수리대"],
  "public-bicycle": [],
} as const;

const installationLabels = new Set(["덮개", "공기주입기", "수리대", "기저귀 교환대", "비상벨"]);
const installed = /^(?:y|yes|true|1|예|유|있음|설치|설치됨|가능)$/i;
const absent = /^(?:n|no|false|0|아니오|무|없음|미설치|불가)$/i;

export function getFacilityDetailItems(facility: Facility) {
  function item(label: string, value: string | null | undefined) {
    const trimmed = value?.trim();
    return trimmed ? [{ label, value: trimmed }] : [];
  }
  const normalizeAddress = (value: string | null) => value?.trim().replace(/\s+/g, " ");
  const addresses = [
    ...item(facility.type === "public-bicycle" ? "주소" : "도로명주소", facility.roadAddress),
    ...(normalizeAddress(facility.roadAddress) !== normalizeAddress(facility.lotAddress) ? item("지번주소", facility.lotAddress) : []),
  ];
  const information = facility.type === "public-bicycle"
    ? item("운영 서비스", facility.provider ? PROVIDER_LABELS[facility.provider] : undefined)
    : [
      ...item("운영시간", facility.openingHours),
      ...item(facility.type === "bicycle-parking" ? "관리기관" : "운영기관", facility.managingAgency),
      ...item("연락처", facility.contactPhone),
    ];
  const amenities = amenityLabels[facility.type].flatMap<{
    label: string; value: string; state: "present" | "absent" | "unknown" | "detail";
  }>(label => {
    const value = facility.amenities.find(amenity => amenity.label === label && amenity.value.trim())?.value.trim();
    if (!value) return [];
    if (installationLabels.has(label)) {
      const state = installed.test(value) ? "present" : absent.test(value) ? "absent" : "unknown";
      return [{ label: label === "덮개" ? "지붕" : label, value: state === "present" ? "있음" : state === "absent" ? "없음" : "미확인", state }];
    }
    const unit = label === "보관 가능 대수" ? "대" : label.endsWith("변기 수") ? "개" : "";
    return [{ label, value: unit && /^\d+$/.test(value) ? `${value}${unit}` : value, state: "detail" }];
  });
  return { addresses, information, amenities };
}
