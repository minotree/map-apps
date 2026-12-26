import { toLonLat, transformExtent } from "ol/proj.js";
import type { Extent } from "ol/extent.js";
import { viewportSearchBounds, type ParkMapView, type SearchBounds } from "@map-apps/park-core";

export interface ParkViewport {
  view: ParkMapView;
  bounds: SearchBounds | null;
  key: string;
}

export function describeViewport(center: number[], zoom: number, extent: Extent): ParkViewport {
  const [longitude, latitude] = toLonLat(center);
  // transformExtent preserves unwrapped longitudes for date-line crossings.
  const geographicExtent = transformExtent(extent, "EPSG:3857", "EPSG:4326");
  return {
    view: { center: { longitude, latitude }, zoom },
    bounds: viewportSearchBounds(geographicExtent),
    key: geographicExtent.map(value => value.toFixed(8)).join(","),
  };
}
