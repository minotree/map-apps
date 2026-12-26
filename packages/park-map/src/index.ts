import Map from "ol/Map.js";
import View from "ol/View.js";
import TileLayer from "ol/layer/Tile.js";
import XYZ from "ol/source/XYZ.js";
import { fromLonLat } from "ol/proj.js";
import { unByKey } from "ol/Observable.js";
import { boundingExtent, getWidth, getHeight } from "ol/extent.js";
import type Feature from "ol/Feature.js";
import type { Coordinates, LocationPosition, Facility } from "@map-apps/park-core";
import { createLocationFeatures } from "./locationFeatures";
import { createFacilityMarkers } from "./facilityMarkers.ts";

export type MapStatus = "loading" | "ready" | "error";

export interface ParkMapOptions {
  target: HTMLElement;
  apiKey: string;
  onStatusChange?: (status: MapStatus) => void;
  onFacilitySelect?: (facility: Facility) => void;
  onClusterSelect?: (facilities: readonly Facility[]) => void;
}

export interface ParkMapController {
  setFacilities(facilities: readonly Facility[]): void;
  setSelectedFacilityId(id: string | null): void;
  setUserLocation(position: LocationPosition | null, radiusMeters?: number): void;
  setCenter(center: Coordinates, zoom?: number): void;
  updateSize(): void;
  dispose(): void;
}

export function createParkMap({ target, apiKey, onStatusChange, onFacilitySelect, onClusterSelect }: ParkMapOptions): ParkMapController {
  if (!apiKey.trim()) throw new Error("VWorld 인증키가 필요합니다.");
  const source = new XYZ({
    url: `https://api.vworld.kr/req/wmts/1.0.0/${encodeURIComponent(apiKey)}/Base/{z}/{y}/{x}.png`,
    attributions: "© VWorld",
    crossOrigin: "anonymous",
  });
  let pending = 0;
  let failed = false;
  let disposed = false;
  const listeners = [
    source.on("tileloadstart", () => {
      if (disposed) return;
      if (pending === 0) failed = false;
      pending += 1;
      onStatusChange?.("loading");
    }),
    source.on("tileloadend", () => finish(false)),
    source.on("tileloaderror", () => finish(true)),
  ];
  function finish(error: boolean) {
    if (disposed) return;
    failed ||= error;
    pending = Math.max(0, pending - 1);
    onStatusChange?.(failed ? "error" : pending > 0 ? "loading" : "ready");
  }
  onStatusChange?.("loading");
  const location = createLocationFeatures();
  const facilities = createFacilityMarkers();
  const map = new Map({
    target,
    layers: [new TileLayer({ source }), ...facilities.layers, location.layer],
    view: new View({ center: fromLonLat([127.5, 36.5]), zoom: 7 }),
  });
  const clickListener = map.on("singleclick", event => {
    const members = map.forEachFeatureAtPixel(event.pixel, feature => {
      const contained = feature.get("features") as Feature[] | undefined;
      return contained?.map(member => member.get("facility") as Facility);
    }, { hitTolerance: 12, layerFilter: layer => facilities.layers.some(candidate => candidate === layer) });
    if (!members?.length) return;
    if (members.length === 1) { onFacilitySelect?.(members[0]); return; }
    onClusterSelect?.(members);
    const extent = boundingExtent(members.map(member => fromLonLat([member.coordinates.longitude, member.coordinates.latitude])));
    if (getWidth(extent) < 1 && getHeight(extent) < 1) {
      map.getView().setCenter([extent[0], extent[1]]);
      map.getView().setZoom(Math.min(19, (map.getView().getZoom() ?? 14) + 2));
    }
    else map.getView().fit(extent, { padding: [60, 60, 60, 60], maxZoom: 19, duration: 200 });
  });
  const observer = new ResizeObserver(() => map.updateSize());
  observer.observe(target);
  return {
    setFacilities(next) { if (!disposed) facilities.update(next); },
    setSelectedFacilityId(id) { if (!disposed) facilities.select(id); },
    setUserLocation(position, radiusMeters) { if (!disposed) location.update(position, radiusMeters); },
    setCenter(center, zoom) {
      if (disposed) return;
      map.getView().setCenter(fromLonLat([center.longitude, center.latitude]));
      if (zoom !== undefined) map.getView().setZoom(zoom);
    },
    updateSize() { if (!disposed) map.updateSize(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      observer.disconnect();
      unByKey(listeners);
      unByKey(clickListener);
      map.setTarget(undefined);
      map.dispose();
      location.dispose();
      facilities.dispose();
      source.dispose();
    },
  };
}
