import Map from "ol/Map.js";
import View from "ol/View.js";
import TileLayer from "ol/layer/Tile.js";
import XYZ from "ol/source/XYZ.js";
import { fromLonLat } from "ol/proj.js";
import { unByKey } from "ol/Observable.js";
import { boundingExtent, getWidth, getHeight } from "ol/extent.js";
import { defaults as defaultInteractions } from "ol/interaction/defaults.js";
import Attribution from "ol/control/Attribution.js";
import { defaults as defaultControls } from "ol/control/defaults.js";
import { circular } from "ol/geom/Polygon.js";
import type Feature from "ol/Feature.js";
import type { Coordinates, LocationPosition, Facility, ParkMapView } from "@map-apps/park-core";
import { createLocationFeatures } from "./locationFeatures";
import { createFacilityMarkers } from "./facilityMarkers.ts";
export { FACILITY_MARKER_COLORS, facilityMarkerImage } from "./facilityMarkers.ts";
import { describeViewport, type ParkViewport } from "./viewport.ts";
export type { ParkViewport } from "./viewport.ts";

export type MapStatus = "loading" | "ready" | "error";

export interface ParkMapOptions {
  target: HTMLElement;
  apiKey: string;
  initialView?: ParkMapView;
  attributionTarget?: HTMLElement;
  onStatusChange?: (status: MapStatus) => void;
  onViewportChange?: (viewport: ParkViewport) => void;
  onViewportMoving?: () => void;
  onFacilitySelect?: (facility: Facility) => void;
  onClusterSelect?: (facilities: readonly Facility[]) => void;
  onBackgroundClick?: () => void;
}

export interface ParkMapController {
  setFacilities(facilities: readonly Facility[]): void;
  setSelectedFacilityId(id: string | null): void;
  setUserLocation(position: LocationPosition | null, radiusMeters?: number | null, searchCenter?: Coordinates): void;
  fitInitialSearch(center: Coordinates, radiusMeters: number): ParkMapView | undefined;
  setCenter(center: Coordinates, zoom?: number): void;
  closeAttribution(): void;
  updateSize(): void;
  dispose(): void;
}

export function createParkMap({
  target, apiKey, initialView, attributionTarget, onStatusChange, onViewportChange,
  onViewportMoving, onFacilitySelect, onClusterSelect, onBackgroundClick,
}: ParkMapOptions): ParkMapController {
  const source = apiKey.trim() ? new XYZ({
    url: `https://api.vworld.kr/req/wmts/1.0.0/${encodeURIComponent(apiKey)}/Base/{z}/{y}/{x}.png`,
    attributions: "© VWorld",
    crossOrigin: "anonymous",
  }) : undefined;
  let pending = 0;
  let failed = false;
  let disposed = false;
  const listeners = source ? [
    source.on("tileloadstart", () => {
      if (disposed) return;
      if (pending === 0) failed = false;
      pending += 1;
      onStatusChange?.("loading");
    }),
    source.on("tileloadend", () => finish(false)),
    source.on("tileloaderror", () => finish(true)),
  ] : [];
  function finish(error: boolean) {
    if (disposed) return;
    failed ||= error;
    pending = Math.max(0, pending - 1);
    onStatusChange?.(failed ? "error" : pending > 0 ? "loading" : "ready");
  }
  if (source) onStatusChange?.("loading");
  const location = createLocationFeatures();
  const facilities = createFacilityMarkers();
  const attribution = new Attribution({ target: attributionTarget, tipLabel: "지도 출처" });
  const map = new Map({
    target,
    layers: [...(source ? [new TileLayer({ source })] : []), ...facilities.layers, location.layer],
    controls: defaultControls({ attribution: false }).extend([attribution]),
    interactions: defaultInteractions({ dragPan: true, pinchZoom: true, pinchRotate: false, altShiftDragRotate: false }),
    view: new View({
      center: fromLonLat(initialView ? [initialView.center.longitude, initialView.center.latitude] : [127.5, 36.5]),
      zoom: initialView?.zoom ?? 7,
      maxZoom: 19,
      enableRotation: false,
    }),
  });
  let lastKey: string | undefined;
  let fittedView: ParkMapView | undefined;
  let moving = false;
  function readViewport() {
    const size = map.getSize(), view = map.getView();
    const center = view.getCenter(), zoom = view.getZoom();
    if (!size?.every(value => value > 0) || !center || zoom === undefined) return undefined;
    return describeViewport(center, zoom, view.calculateExtent(size));
  }
  function publishViewport() {
    const viewport = readViewport();
    if (!viewport || matchesInitialView(viewport.view) || (!moving && viewport.key === lastKey)) return;
    fittedView = undefined;
    moving = false;
    lastKey = viewport.key;
    onViewportChange?.(viewport);
  }
  function matchesInitialView(view: ParkMapView) {
    return fittedView?.zoom === view.zoom && fittedView.center.longitude === view.center.longitude
      && fittedView.center.latitude === view.center.latitude;
  }
  const movementListeners = [
    map.on("movestart", () => {
      const viewport = readViewport();
      if (!viewport || matchesInitialView(viewport.view) || viewport.key === lastKey || moving) return;
      fittedView = undefined;
      moving = true;
      onViewportMoving?.();
    }),
    map.on("moveend", publishViewport),
  ];
  let frame = requestAnimationFrame(publishViewport);
  const clickListener = map.on("singleclick", event => {
    attribution.setCollapsed(true);
    const members = map.forEachFeatureAtPixel(event.pixel, feature => {
      const contained = feature.get("features") as Feature[] | undefined;
      return contained?.map(member => member.get("facility") as Facility);
    }, { hitTolerance: 12, layerFilter: layer => facilities.layers.some(candidate => candidate === layer) });
    if (!members?.length) { onBackgroundClick?.(); return; }
    if (members.length === 1) { onFacilitySelect?.(members[0]); return; }
    onClusterSelect?.(members);
    const extent = boundingExtent(members.map(member => fromLonLat([member.coordinates.longitude, member.coordinates.latitude])));
    if (getWidth(extent) < 1 && getHeight(extent) < 1) {
      map.getView().setCenter([extent[0], extent[1]]);
      map.getView().setZoom(Math.min(19, (map.getView().getZoom() ?? 14) + 2));
    }
    else map.getView().fit(extent, { padding: [60, 60, 60, 60], maxZoom: 19, duration: 200 });
  });
  const observer = new ResizeObserver(() => {
    map.updateSize();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const view = map.getView();
      if (!view.getInteracting() && !view.getAnimating()) publishViewport();
    });
  });
  observer.observe(target);
  return {
    setFacilities(next) { if (!disposed) facilities.update(next); },
    setSelectedFacilityId(id) { if (!disposed) facilities.select(id); },
    setUserLocation(position, radiusMeters = null, searchCenter) { if (!disposed) location.update(position, radiusMeters, searchCenter); },
    fitInitialSearch(center, radiusMeters) {
      if (disposed) return;
      const view = map.getView();
      const coordinates = [center.longitude, center.latitude];
      const area = circular(coordinates, radiusMeters, 64).transform("EPSG:4326", "EPSG:3857");
      view.cancelAnimations();
      view.fit(area, { size: map.getSize(), padding: [16, 16, 16, 16] });
      view.setCenter(fromLonLat(coordinates));
      const viewport = readViewport();
      fittedView = viewport?.view;
      lastKey = viewport?.key;
      moving = false;
      return viewport?.view;
    },
    setCenter(center, zoom) {
      if (disposed) return;
      map.getView().setCenter(fromLonLat([center.longitude, center.latitude]));
      if (zoom !== undefined) map.getView().setZoom(zoom);
    },
    closeAttribution() { if (!disposed) attribution.setCollapsed(true); },
    updateSize() { if (!disposed) map.updateSize(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      unByKey(listeners);
      unByKey(movementListeners);
      unByKey(clickListener);
      map.setTarget(undefined);
      map.dispose();
      location.dispose();
      facilities.dispose();
      source?.dispose();
    },
  };
}
