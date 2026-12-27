import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  DEFAULT_SEARCH_RADIUS_METERS, FACILITY_TYPES, LOCATION_INFORMATION_NOTICE_VERSION, distanceMeters, sortFacilities,
  type Coordinates, type Facility, type FacilityType, type FacilityRepository, type LocationProvider,
  type LocationErrorCode, type ParkMapView, type ParkPreferencesStore,
} from "@map-apps/park-core";
import { createParkMap, FACILITY_MARKER_COLORS, type MapStatus, type ParkMapController } from "@map-apps/park-map";
import { useLocation } from "./useLocation";
import { LocationNotice } from "./LocationNotice";
import { FacilityDetails } from "./FacilityDetails";
import { useNearbyFacilities } from "./useNearbyFacilities";
import type { NavigationEnvironment } from "./NavigationEnvironment";

export interface ParkAppProps {
  vworldApiKey?: string;
  locationProvider?: LocationProvider;
  facilityRepository?: FacilityRepository;
  preferencesStore?: ParkPreferencesStore;
  radiusMeters?: number;
  copyAddress?: (address: string) => Promise<void>;
  navigationEnvironment?: NavigationEnvironment;
  selection?: { facility: Facility; onClose: () => void };
}

const locationErrors: Record<LocationErrorCode, string> = {
  "permission-denied": "위치 권한이 거부되었습니다. 설정에서 허용해 주세요.",
  unavailable: "현재 위치를 확인하지 못했습니다. 위치 설정을 확인해 주세요.",
  timeout: "위치 확인 시간이 초과되었습니다. 다시 시도해 주세요.",
  unsupported: "이 환경에서는 위치 기능을 지원하지 않습니다.",
  "insecure-context": "위치 기능은 HTTPS 또는 localhost에서 이용해 주세요.",
};

function formatDistance(meters: number) {
  return `직선거리 ${Math.round(meters).toLocaleString("ko-KR")}m`;
}

export function ParkApp({ vworldApiKey, locationProvider, facilityRepository, preferencesStore, radiusMeters = DEFAULT_SEARCH_RADIUS_METERS,
  copyAddress, navigationEnvironment, selection }: ParkAppProps) {
  const [saved] = useState(() => preferencesStore?.load() ?? {});
  const [view, setView] = useState<ParkMapView | undefined>(saved.view);
  const [types, setTypes] = useState<readonly FacilityType[]>(saved.types ?? FACILITY_TYPES.map(type => type.id));
  const [noticeVersion, setNoticeVersion] = useState(saved.noticeVersion);
  const [listOpen, setListOpen] = useState(false);
  const listId = useId();
  const mapElement = useRef<HTMLDivElement>(null);
  const listElement = useRef<HTMLElement>(null);
  const detailsElement = useRef<HTMLDivElement>(null);
  const attributionElement = useRef<HTMLDivElement>(null);
  const externalSelection = useRef(selection);
  const [mapController, setMapController] = useState<ParkMapController | null>(null);
  const [mapStatus, setMapStatus] = useState<MapStatus>("loading");
  const [initialCenter, setInitialCenter] = useState<Coordinates | null>(null);
  const handledFix = useRef<object | null>(null);
  const { state, position, requestedPosition, locate } = useLocation(locationProvider);
  const { result: nearby, controller: search } = useNearbyFacilities(facilityRepository);
  const visible = useMemo(() => nearby.facilities.filter(facility => types.includes(facility.type)), [nearby.facilities, types]);
  const sorted = useMemo(() => sortFacilities(visible, position?.coordinates), [visible, position?.coordinates]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clusterIds, setClusterIds] = useState<ReadonlySet<string> | null>(null);
  const selected = visible.find(facility => facility.id === selectedId);
  const currentSelection = selection ?? (selected ? { facility: selected, onClose: () => setSelectedId(null) } : undefined);
  const cluster = clusterIds ? sorted.filter(facility => clusterIds.has(facility.id)) : [];
  const listed = cluster.length ? cluster : sorted;
  const confirmNotice = () => setNoticeVersion(LOCATION_INFORMATION_NOTICE_VERSION);

  useEffect(() => { externalSelection.current = selection; }, [selection]);

  useEffect(() => {
    const document = mapElement.current?.ownerDocument;
    if (!document) return;
    function insidePanel(target: Node) {
      return listElement.current?.contains(target) || detailsElement.current?.contains(target);
    }
    let startedInside = false;
    function pointerDown(event: PointerEvent) {
      startedInside = event.target instanceof Node && !!insidePanel(event.target);
    }
    function outsideClick(event: MouseEvent) {
      const startedInPanel = event.detail > 0 && startedInside;
      startedInside = false;
      const target = event.target;
      if (!(target instanceof Element) || target.closest("dialog[open]")) return;
      // Canvas taps are resolved by OpenLayers after excluding drag, pinch and double-click gestures.
      if (mapElement.current?.contains(target) && !target.closest(".ol-control")) return;
      if (!attributionElement.current?.contains(target)) mapController?.closeAttribution();
      if (startedInPanel || insidePanel(target)) return;
      setListOpen(false);
      setClusterIds(null);
      setSelectedId(null);
      externalSelection.current?.onClose();
    }
    document.addEventListener("pointerdown", pointerDown, true);
    document.addEventListener("click", outsideClick, true);
    return () => {
      document.removeEventListener("pointerdown", pointerDown, true);
      document.removeEventListener("click", outsideClick, true);
    };
  }, [mapController]);

  useEffect(() => {
    preferencesStore?.save({ view, types, noticeVersion });
  }, [preferencesStore, view, types, noticeVersion]);

  useEffect(() => {
    if (!mapElement.current) return;
    const map = createParkMap({
      target: mapElement.current,
      apiKey: vworldApiKey ?? "",
      initialView: saved.view,
      attributionTarget: attributionElement.current ?? undefined,
      onStatusChange: setMapStatus,
      onViewportMoving: () => {
        setInitialCenter(null);
        search.search("moving");
      },
      onViewportChange: viewport => {
        setView(viewport.view);
        setInitialCenter(null);
        search.search(viewport.bounds ? { kind: "viewport", bounds: viewport.bounds } : null);
      },
      onBackgroundClick: () => {
        setListOpen(false);
        setClusterIds(null);
        setSelectedId(null);
        externalSelection.current?.onClose();
      },
      onFacilitySelect: facility => {
        setListOpen(false);
        setClusterIds(null);
        if (externalSelection.current && externalSelection.current.facility.id !== facility.id) externalSelection.current.onClose();
        setSelectedId(facility.id);
      },
      onClusterSelect: facilities => {
        externalSelection.current?.onClose();
        setClusterIds(new Set(facilities.map(facility => facility.id)));
        setSelectedId(null);
        setListOpen(true);
      },
    });
    setMapController(map);
    return () => { map.dispose(); setMapController(null); };
  }, [vworldApiKey, saved.view, search]);

  useEffect(() => {
    mapController?.setUserLocation(position, initialCenter ? radiusMeters : null, initialCenter ?? undefined);
  }, [mapController, position, initialCenter, radiusMeters]);
  useEffect(() => {
    if (!mapController || !requestedPosition || handledFix.current === requestedPosition) return;
    const firstFix = handledFix.current === null;
    handledFix.current = requestedPosition;
    const center = requestedPosition.coordinates;
    if (!firstFix) {
      mapController.setCenter(center, Math.max(view?.zoom ?? 14, 14));
      return;
    }
    const initialView = mapController.fitInitialSearch(center, radiusMeters);
    if (initialView) setView(initialView);
    setInitialCenter(center);
    search.search({ kind: "radius", center, radiusMeters });
  }, [mapController, requestedPosition, radiusMeters, search, view?.zoom]);
  useEffect(() => { mapController?.setFacilities(visible); }, [mapController, visible]);
  useEffect(() => { mapController?.setSelectedFacilityId(currentSelection?.facility.id ?? null); }, [mapController, currentSelection?.facility.id]);

  const tileMessage = !vworldApiKey?.trim() ? "배경 지도를 사용할 수 없습니다."
    : mapStatus === "loading" ? "지도를 불러오고 있습니다."
      : mapStatus === "error" ? "지도 타일을 불러오지 못했습니다." : null;

  return (
    <main className="app">
      <header className="header">
        <div className="brand">
          <span className="brand-icon" aria-hidden="true">⌖</span>
          <div><h1>동네콕</h1><p>내 주변의 공원과 편의시설을 한눈에</p></div>
        </div>
        <LocationNotice initiallyOpen={saved.noticeVersion !== LOCATION_INFORMATION_NOTICE_VERSION}
          onConfirm={confirmNotice} />
      </header>
      <section className="map-section">
        <div ref={mapElement} className="map" tabIndex={0} aria-label="주변 시설 지도" />
        {tileMessage && <div className="map-status" role="status">{tileMessage}</div>}
        <div className="map-controls">
          <div className="location-panel">
            {state.status !== "idle" && <p role="status" className="location-status">
              {state.status === "loading" && "위치 확인 중…"}
              {state.status === "ready" && `정확도 약 ${Math.round(state.position.accuracyMeters)}m`}
              {state.status === "error" && locationErrors[state.code]}
            </p>}
            <button type="button" className="location-button" aria-label="현재 위치" title="현재 위치"
              onClick={() => void locate()} disabled={state.status === "loading"}>
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2.5" fill="currentColor" />
                <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
              </svg>
            </button>
          </div>
          <div ref={attributionElement} className="map-attribution" />
        </div>
        {currentSelection && <div ref={detailsElement} className="facility-details-overlay">
          <FacilityDetails facility={currentSelection.facility} onClose={currentSelection.onClose} onNoticeConfirm={confirmNotice} copyAddress={copyAddress}
            navigationEnvironment={navigationEnvironment}
            distanceLabel={position ? formatDistance(distanceMeters(position.coordinates, currentSelection.facility.coordinates)) : undefined} />
        </div>}
      </section>
      <section ref={listElement} className="facility-results" aria-label="주변 시설 목록">
        <div className="facility-results-heading">
          <p role="status" className="facility-summary">
            {nearby.status === "limited" && "지도를 확대하면 주변 시설을 확인할 수 있습니다."}
            {nearby.status === "loading" && "시설을 찾고 있습니다."}
            {nearby.status === "moving" && "지도 이동 중"}
            {nearby.status === "error" && nearby.message}
            {nearby.status === "ready" && (visible.length
              ? `${initialCenter ? `반경 ${radiusMeters / 1000}km` : "지도 영역"} · ${visible.length}개 시설`
              : "선택한 시설 유형의 검색 결과가 없습니다.")}
          </p>
          <button type="button" className="information-button" aria-expanded={listOpen} aria-controls={listId}
            onClick={() => setListOpen(open => !open)}>{listOpen ? "목록 접기" : "목록 펼치기"}</button>
        </div>
        {nearby.status === "error" && <button type="button" className="information-button" onClick={search.retry}>시설 조회 다시 시도</button>}
        <div id={listId} className="facility-list" hidden={!listOpen}>{listOpen && <>
          {cluster.length > 0 && <button type="button" className="information-button" onClick={() => setClusterIds(null)}>군집 내 {listed.length}개 시설 · 전체 목록 보기</button>}
          <ul>{listed.map(facility => <li key={facility.id}>
            <button type="button" aria-pressed={facility.id === currentSelection?.facility.id} onClick={() => setSelectedId(facility.id)}>
              <span>{facility.name}</span><small>{FACILITY_TYPES.find(type => type.id === facility.type)?.label}
                {facility.distanceMeters !== null && ` · ${formatDistance(facility.distanceMeters)}`}</small>
            </button>
          </li>)}</ul>
        </>}</div>
      </section>
      <footer className="footer">
        {FACILITY_TYPES.map(({ id, label }) => <label key={id} className={`facility-filter facility-filter-${id}`}
          style={{ "--facility-color": FACILITY_MARKER_COLORS[id] } as CSSProperties}>
          <input type="checkbox" checked={types.includes(id)} onChange={event => {
            const checked = event.target.checked;
            setSelectedId(null);
            setClusterIds(null);
            setTypes(current => checked ? [...current, id] : current.filter(type => type !== id));
          }} />{label}
        </label>)}
      </footer>
    </main>
  );
}
