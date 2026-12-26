import { useEffect, useRef } from "react";
import { FACILITY_TYPES, ESTIMATED_RESTROOM_NOTICE, needsEstimatedLocationNotice, type Facility } from "@map-apps/park-core";
import { LocationNotice } from "./LocationNotice";
import { FACILITY_SOURCE_LABELS, getFacilityDetailItems } from "./facilityPresentation.ts";

/** 실제 시설을 전달받는 공통 상세 화면. 데이터 조회·선택은 호스트가 담당한다. */
export function FacilityDetails({ facility, onClose, distanceLabel, onNoticeConfirm }: {
  facility: Facility;
  onClose: () => void;
  distanceLabel?: string;
  onNoticeConfirm?: () => void;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    closeButton.current?.focus({ preventScroll: true });
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true }); };
  }, []);
  return <section className="facility-details" aria-label="시설 상세정보"
    onKeyDown={event => { if (event.key === "Escape" && !event.defaultPrevented) onClose(); }}>
    <div className="facility-details-heading"><h2>{facility.name}</h2>
      <button ref={closeButton} type="button" className="information-button" onClick={onClose}>상세 닫기</button></div>
    {distanceLabel && <p>{distanceLabel}</p>}
    <p>출처: {FACILITY_SOURCE_LABELS[facility.sourceTable]}</p>
    {facility.type === "toilet" && needsEstimatedLocationNotice(facility.coordinateMatchStatus) &&
      <p className="estimated-location-notice">{ESTIMATED_RESTROOM_NOTICE}</p>}
    <dl>
      <dt>시설 유형</dt><dd>{FACILITY_TYPES.find(type => type.id === facility.type)?.label}</dd>
      {getFacilityDetailItems(facility).map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
    </dl>
    <LocationNotice onConfirm={onNoticeConfirm} />
  </section>;
}
