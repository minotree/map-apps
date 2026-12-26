import { formatFacilityPhone, type Facility } from "@map-apps/park-core";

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
const restroomCategories = new Set(["공중화장실", "개방화장실", "간이화장실", "이동화장실"]);
const detailTypeNames = {
  park: "공원",
  toilet: "공중화장실",
  "bicycle-parking": "개인 자전거 보관소",
  "public-bicycle": "공공자전거 대여소",
};

export function getFacilityDetailType(facility: Facility): string {
  const category = facility.restroomCategory?.trim();
  return facility.type === "toilet" && category && restroomCategories.has(category) ? category : detailTypeNames[facility.type];
}

function restroomHours(value: string | null) {
  const parts = [...new Set(value?.split("·").map(part => part.trim()).filter(Boolean))];
  const hasTimeRange = parts.some(part => /\d{1,2}:\d{2}\s*[~～–-]\s*\d{1,2}:\d{2}/.test(part));
  return (hasTimeRange ? parts.filter(part => part !== "정시") : parts).join(" · ");
}

export function getFacilityDetailItems(facility: Facility) {
  function item(label: string, value: string | null | undefined): { label: string; value: string; href?: `tel:${string}` }[] {
    const trimmed = value?.trim();
    return trimmed ? [{ label, value: trimmed }] : [];
  }
  const normalizeAddress = (value: string | null) => value?.trim().replace(/\s+/g, " ");
  const addresses = [
    ...item(facility.type === "public-bicycle" ? "주소" : "도로명주소", facility.roadAddress),
    ...(normalizeAddress(facility.roadAddress) !== normalizeAddress(facility.lotAddress) ? item("지번주소", facility.lotAddress) : []),
  ];
  const restroom = facility.type === "toilet";
  const hasContact = restroom || facility.type === "bicycle-parking";
  const phone = hasContact ? formatFacilityPhone(facility.contactPhone) : null;
  const information = facility.type === "public-bicycle"
    ? item("운영 서비스", facility.provider ? PROVIDER_LABELS[facility.provider] : undefined)
    : [
      ...item("운영시간", restroom ? restroomHours(facility.openingHours) : facility.openingHours),
      ...item(hasContact ? "관리기관" : "운영기관",
        restroom && facility.managingAgency?.trim() === "민간" ? "미확인" : facility.managingAgency),
      ...(hasContact ? [phone
        ? { label: "관리기관 연락처", value: phone.display, href: phone.href }
        : { label: "관리기관 연락처", value: "미확인" }] : []),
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
