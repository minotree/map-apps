import { FACILITY_TYPES, ESTIMATED_RESTROOM_NOTICE, needsEstimatedLocationNotice, type Facility } from "@map-apps/park-core";
import { LocationNotice } from "./LocationNotice";
import { FACILITY_SOURCE_LABELS, getFacilityDetailItems } from "./facilityPresentation.ts";

/** 실제 시설을 전달받는 공통 상세 화면. 데이터 조회·선택은 호스트가 담당한다. */
export function FacilityDetails({ facility, onClose }: { facility: Facility; onClose: () => void }) {
  return <section className="facility-details" aria-label="시설 상세정보">
    <div className="facility-details-heading"><h2>{facility.name}</h2>
      <button type="button" className="information-button" onClick={onClose}>상세 닫기</button></div>
    <p>출처: {FACILITY_SOURCE_LABELS[facility.sourceTable]}</p>
    {facility.type === "toilet" && needsEstimatedLocationNotice(facility.coordinateMatchStatus) &&
      <p className="estimated-location-notice">{ESTIMATED_RESTROOM_NOTICE}</p>}
    <dl>
      <dt>시설 유형</dt><dd>{FACILITY_TYPES.find(type => type.id === facility.type)?.label}</dd>
      {getFacilityDetailItems(facility).map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
      {facility.provider && <><dt>제공자</dt><dd>{facility.provider}</dd></>}
      {facility.stationId && <><dt>원본 대여소 ID</dt><dd>{facility.stationId}</dd></>}
      {facility.coordinateMatchStatus && <><dt>좌표 매칭 상태</dt><dd>{facility.coordinateMatchStatus}</dd></>}
      {facility.matchedEntranceCount !== null && <><dt>매칭 출입구 수</dt><dd>{facility.matchedEntranceCount}</dd></>}
      {facility.coordinateStatus && <><dt>좌표 상태</dt><dd>{facility.coordinateStatus}</dd></>}
      {facility.sourceStatus && <><dt>원본 상태</dt><dd>{facility.sourceStatus}</dd></>}
    </dl>
    <LocationNotice />
  </section>;
}
