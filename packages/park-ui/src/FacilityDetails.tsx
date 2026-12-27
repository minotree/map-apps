import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ESTIMATED_RESTROOM_NOTICE, needsEstimatedLocationNotice, type Facility } from "@map-apps/park-core";
import { FACILITY_MARKER_COLORS, facilityMarkerImage } from "@map-apps/park-map";
import { LocationNotice } from "./LocationNotice";
import { FACILITY_SOURCE_LABELS, getFacilityDetailItems, getFacilityDetailType } from "./facilityPresentation.ts";
import { destinationMapLinks } from "@map-apps/park-core";
import type { NavigationEnvironment } from "./NavigationEnvironment";

const icons = {
  close: "m6 6 12 12M18 6 6 18",
  pin: "M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0ZM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  copy: "M8 8h12v12H8zM16 8V4H4v12h4",
  amenity: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  present: "m5 12 4 4L19 6",
  absent: "M6 12h12",
  unknown: "M9 8a3 3 0 1 1 4 2.8c-1 .4-1 1.2-1 2.2m0 4h.01",
};

function DetailIcon({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>;
}

function FacilityAddresses({ addresses, copyAddress }: {
  addresses: readonly { label: string; value: string }[];
  copyAddress?: (address: string) => Promise<void>;
}) {
  const [feedback, setFeedback] = useState("");
  const latest = useRef(0);
  if (!addresses.length) return null;

  async function copy(address: string) {
    const request = ++latest.current;
    setFeedback("");
    try {
      if (!copyAddress) throw new Error("Clipboard unavailable");
      await copyAddress(address);
      if (latest.current === request) setFeedback("주소를 복사했습니다.");
    } catch {
      if (latest.current === request) setFeedback("주소를 복사하지 못했습니다. 주소를 직접 선택해 주세요.");
    }
  }
  return <section className="facility-detail-block facility-addresses" aria-label="주소">
    <h3><DetailIcon name="pin" />주소</h3>
    <dl>
      {addresses.map(({ label, value }) => <div key={label} className="facility-address">
        <dt>{label}</dt><dd>{value}</dd>
        <button type="button" className="information-button facility-copy" aria-label={`${label} 복사`} onClick={() => void copy(value)}>
          <DetailIcon name="copy" />복사
        </button>
      </div>)}
    </dl>
    <p className="facility-copy-feedback" role="status">{feedback}</p>
  </section>;
}

/** 실제 시설을 전달받는 공통 상세 화면. 데이터 조회·선택은 호스트가 담당한다. */
export function FacilityDetails({ facility, onClose, distanceLabel, onNoticeConfirm, copyAddress, navigationEnvironment }: {
  facility: Facility;
  onClose: () => void;
  distanceLabel?: string;
  onNoticeConfirm?: () => void;
  copyAddress?: (address: string) => Promise<void>;
  navigationEnvironment?: NavigationEnvironment;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    closeButton.current?.focus({ preventScroll: true });
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => { if (sheet.current) sheet.current.scrollTop = 0; }, [facility.id]);
  const { addresses, information, amenities } = getFacilityDetailItems(facility);
  const typeName = getFacilityDetailType(facility);
  const informationHeading = facility.type === "toilet" ? "이용 및 관리 정보" : "운영 정보";
  const parkType = facility.type === "park" && facility.parkType?.trim();
  const mobile = navigationEnvironment?.platform === "ios" || navigationEnvironment?.platform === "android";
  const links = destinationMapLinks(facility, mobile ? navigationEnvironment.appName : undefined, navigationEnvironment?.platform);
  const iconForState = { detail: "amenity", present: "present", absent: "absent", unknown: "unknown" } as const;
  return <section ref={sheet} className="facility-details" aria-label="시설 상세정보"
    style={{ "--facility-color": FACILITY_MARKER_COLORS[facility.type] } as CSSProperties}
    onKeyDown={event => { if (event.key === "Escape" && !event.defaultPrevented) onClose(); }}>
    <header className="facility-details-heading">
      <img src={facilityMarkerImage(facility.type)} width="38" height="38" alt="" />
      <div className="facility-title">
        <p className="facility-type">{typeName}{parkType && parkType !== typeName && ` · ${parkType}`}</p>
        <h2>{facility.name}</h2>
        {distanceLabel && <p className="facility-distance">{distanceLabel}</p>}
      </div>
      <button ref={closeButton} type="button" className="information-button facility-close" aria-label="상세 닫기" onClick={onClose}>
        <DetailIcon name="close" />
      </button>
    </header>
    <div className="facility-details-body">
      {links && <section className="facility-detail-block" aria-label="외부 지도 길찾기">
        <div className="route-controls">
          {(links.kakaoApp || links.kakao) && <a className="information-button route-primary" href={links.kakaoApp ?? links.kakao ?? undefined}
            target={links.kakaoApp ? undefined : "_blank"} rel="noreferrer">{links.kakaoApp ? "카카오맵 위치" : "카카오맵 길찾기"}</a>}
          <a className="information-button route-primary" href={links.naverApp ?? links.naverWeb}
            target={links.naverApp ? undefined : "_blank"} rel="noreferrer">{links.naverApp ? "네이버지도 앱" : "네이버지도 웹 검색"}</a>
        </div>
        <div className="route-alternatives">
          {links.kakaoApp && <a href={links.kakaoMobileWeb ?? undefined} target="_blank" rel="noreferrer">카카오맵 모바일 웹</a>}
          {links.kakaoSearch && links.kakaoSearch !== links.kakao && <a href={links.kakaoSearch} target="_blank" rel="noreferrer">카카오맵 장소 검색</a>}
          {links.naverApp && <a href={links.naverWeb} target="_blank" rel="noreferrer">네이버지도 웹 검색</a>}
        </div>
      </section>}
      <FacilityAddresses key={facility.id} addresses={addresses} copyAddress={copyAddress} />
      {information.length > 0 && <section className="facility-detail-block" aria-label={informationHeading}>
        <h3>{informationHeading}</h3>
        <dl className="facility-information">{information.map(({ label, value, href }) => <div key={label}>
          <dt>{label}</dt><dd>{href ? <a className="facility-phone" href={href}>{value}</a> : value}</dd>
        </div>)}</dl>
      </section>}
      {amenities.length > 0 && <section className="facility-detail-block" aria-label="편의시설">
        <h3>편의시설</h3>
        <dl className="facility-amenities">{amenities.map(({ label, value, state }) => <div className="facility-amenity" data-state={state} key={label}>
          <DetailIcon name={iconForState[state]} /><dt>{label}</dt><dd>{value}</dd>
        </div>)}</dl>
      </section>}
      <footer className="facility-details-footer">
        {facility.type === "toilet" && needsEstimatedLocationNotice(facility.coordinateMatchStatus) &&
          <p className="estimated-location-notice">{ESTIMATED_RESTROOM_NOTICE}</p>}
        <div className="facility-source"><p>출처 · {FACILITY_SOURCE_LABELS[facility.sourceTable]}</p>
          <LocationNotice onConfirm={onNoticeConfirm} /></div>
      </footer>
    </div>
  </section>;
}
