import { useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_SEARCH_RADIUS_METERS, FACILITY_TYPES, type Facility, type FacilityType, type FacilityRepository, type LocationProvider, type LocationErrorCode } from "@map-apps/park-core";
import { createParkMap, type MapStatus, type ParkMapController } from "@map-apps/park-map";
import { useLocation } from "./useLocation";
import { LocationNotice } from "./LocationNotice";
import { FacilityDetails } from "./FacilityDetails";
import { useNearbyFacilities } from "./useNearbyFacilities";

export interface ParkAppProps {
  vworldApiKey?: string;
  locationProvider?: LocationProvider;
  facilityRepository?: FacilityRepository;
  radiusMeters?: number;
  selection?: { facility: Facility; onClose: () => void };
}

const locationErrors: Record<LocationErrorCode, string> = {
  "permission-denied": "위치 권한이 거부되었습니다. 브라우저 또는 앱 설정에서 허용한 뒤 다시 시도해 주세요.",
  unavailable: "현재 위치를 확인하지 못했습니다. 위치 설정을 확인하고 다시 시도해 주세요.",
  timeout: "위치 확인 시간이 초과되었습니다. 다시 시도해 주세요.",
  unsupported: "이 환경에서는 위치 기능을 지원하지 않습니다.",
  "insecure-context": "위치 기능은 HTTPS 또는 localhost에서 이용해 주세요.",
};

const messages: Record<MapStatus, string> = {
  loading: "지도를 불러오고 있습니다.",
  ready: "VWorld 지도를 불러왔습니다.",
  error: "지도 타일 로딩 실패: 네트워크와 인증 설정을 확인해 주세요.",
};

export function ParkApp({ vworldApiKey, locationProvider, facilityRepository, radiusMeters = DEFAULT_SEARCH_RADIUS_METERS, selection }: ParkAppProps) {
  const mapElement = useRef<HTMLDivElement>(null);
  const [mapController, setMapController] = useState<ParkMapController | null>(null);
  const { state, position, requestedPosition, locate } = useLocation(locationProvider);
  const nearby = useNearbyFacilities(facilityRepository, position, radiusMeters);
  const [types, setTypes] = useState<readonly FacilityType[]>(FACILITY_TYPES.map(type => type.id));
  const visible = useMemo(() => nearby.facilities.filter(facility => types.includes(facility.type)), [nearby.facilities, types]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clusterIds, setClusterIds] = useState<readonly string[] | null>(null);
  const selected = visible.find(facility => facility.id === selectedId);
  const currentSelection = selection ?? (selected ? { facility: selected, onClose: () => setSelectedId(null) } : undefined);
  const listed = clusterIds ? visible.filter(facility => clusterIds.includes(facility.id)) : visible;
  function selectFacility(facility: Facility) { setSelectedId(facility.id); }
  const [mapStatus, setMapStatus] = useState("지도를 준비하고 있습니다.");
  useEffect(() => {
    if (!mapElement.current) return;
    if (!vworldApiKey?.trim()) {
      setMapStatus("VWorld 인증키를 설정해 주세요.");
      return;
    }
    const map = createParkMap({
      target: mapElement.current,
      apiKey: vworldApiKey,
      onStatusChange: (status) => setMapStatus(messages[status]),
      onFacilitySelect: facility => setSelectedId(facility.id),
      onClusterSelect: facilities => { setClusterIds(facilities.map(facility => facility.id)); setSelectedId(null); },
    });
    setMapController(map);
    return () => { map.dispose(); setMapController(null); };
  }, [vworldApiKey]);

  useEffect(() => { mapController?.setUserLocation(position, radiusMeters); }, [mapController, position, radiusMeters]);
  useEffect(() => {
    if (requestedPosition) mapController?.setCenter(requestedPosition.coordinates, 14);
  }, [mapController, requestedPosition]);
  useEffect(() => { mapController?.setFacilities(visible); setClusterIds(null); }, [mapController, visible]);
  useEffect(() => { mapController?.setSelectedFacilityId(currentSelection?.facility.id ?? null); }, [mapController, currentSelection?.facility.id]);

  return (
    <main className="app">
      <header className="header">
        <div className="brand">
          <span className="brand-icon">⌖</span>
          <div>
            <h1>동네콕</h1>
            <p>내 주변의 공원과 편의시설을 한눈에</p>
          </div>
        </div>
        <LocationNotice initiallyOpen />
      </header>
      <section className="map-section">
        <div ref={mapElement} className="map" tabIndex={0} aria-label="주변 시설 지도" />
        <div className="map-status" role="status" aria-live="polite">{mapStatus}</div>
        <div className="location-panel">
          <button type="button" className="location-button" onClick={() => void locate()} disabled={state.status === "loading"}>
            {state.status === "loading" ? "위치 확인 중…" : state.status === "error" ? "현재 위치 다시 시도" : "현재 위치"}
          </button>
          <p role="status" aria-live="polite" className="location-status">
            {state.status === "idle" && "현재 위치 버튼을 누르면 위치 권한을 확인합니다."}
            {state.status === "loading" && "현재 위치를 확인하고 있습니다."}
            {state.status === "ready" && `위치 확인 완료 · 정확도 약 ${Math.round(state.position.accuracyMeters)}m`}
            {state.status === "error" && locationErrors[state.code]}
          </p>
          {position && <p className="location-legend"><span>파란 실선: 위치 정확도(추정)</span><span>초록 점선: 검색 반경 {radiusMeters / 1000}km</span></p>}
        </div>
        {currentSelection && <div className="facility-details-overlay"><FacilityDetails facility={currentSelection.facility} onClose={currentSelection.onClose} /></div>}
      </section>
      <section className="facility-results" aria-label="주변 시설 목록">
        <p role="status" className="facility-summary">
          {nearby.status === "idle" && "현재 위치를 확인하면 주변 시설을 검색합니다."}
          {nearby.status === "loading" && "주변 시설을 찾고 있습니다."}
          {nearby.status === "error" && nearby.message}
          {nearby.status === "ready" && (visible.length ? `반경 ${radiusMeters / 1000}km · ${visible.length}개 시설` : "선택한 시설 유형의 주변 검색 결과가 없습니다.")}
        </p>
        {nearby.status === "error" && <button className="information-button" onClick={nearby.retry}>시설 조회 다시 시도</button>}
        {clusterIds && <button className="information-button" onClick={() => setClusterIds(null)}>군집 내 {listed.length}개 시설 · 전체 목록 보기</button>}
        {listed.length > 0 && <ul>{listed.map(facility => <li key={facility.id}>
          <button type="button" aria-pressed={facility.id === currentSelection?.facility.id} onClick={() => { selectFacility(facility); mapController?.setCenter(facility.coordinates); }}>
            <span>{facility.name}</span><small>{FACILITY_TYPES.find(type => type.id === facility.type)?.label} · {Math.round(facility.distanceMeters)}m</small>
          </button>
        </li>)}</ul>}
      </section>
      <footer className="footer">
        {FACILITY_TYPES.map(({ id, label }) => <label key={id} className={`facility-filter facility-filter-${id}`}>
          <input type="checkbox" checked={types.includes(id)} onChange={event => { setSelectedId(null); setTypes(current => event.target.checked ? [...current, id] : current.filter(type => type !== id)); }} />{label}
        </label>)}
      </footer>
    </main>
  );
}
