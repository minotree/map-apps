import Feature from "ol/Feature.js";
import Point from "ol/geom/Point.js";
import { circular } from "ol/geom/Polygon.js";
import VectorSource from "ol/source/Vector.js";
import VectorLayer from "ol/layer/Vector.js";
import { fromLonLat } from "ol/proj.js";
import { Fill, Icon, Stroke, Style } from "ol/style.js";
import { DEFAULT_SEARCH_RADIUS_METERS, isValidLocation, type Coordinates, type LocationPosition } from "@map-apps/park-core";

const MAX_VISIBLE_ACCURACY_METERS = 100;

const locationMarkerImage = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
    <circle cx="14" cy="14" r="12" fill="#DC2626" stroke="#fff" stroke-width="4"/>
    <path d="M14 7a5.5 5.5 0 0 0-5.5 5.5c0 3.3 3.3 6.8 5.5 8.5 2.2-1.7 5.5-5.2 5.5-8.5A5.5 5.5 0 0 0 14 7Z" fill="#fff"/>
    <circle cx="14" cy="12.5" r="2" fill="#DC2626"/>
  </svg>`,
);

/** 구면 거리(m)로 만든 원을 지도 투영으로 변환한다. 정확도와 검색 범위는 독립 feature다. */
export function createLocationFeatures() {
  const marker = new Feature(new Point([0, 0]));
  marker.setId("current-location");
  marker.setStyle(new Style({
    image: new Icon({ src: locationMarkerImage }),
    zIndex: 3,
  }));
  const accuracy = new Feature();
  accuracy.setId("location-accuracy");
  const visibleAccuracyStyle = new Style({
    fill: new Fill({ color: "rgba(220, 38, 38, 0.18)" }),
    stroke: new Stroke({ color: "rgba(220, 38, 38, 0.55)", width: 1.5 }), zIndex: 2,
  });
  const transparentAccuracyStyle = new Style({
    fill: new Fill({ color: "transparent" }),
    stroke: new Stroke({ color: "transparent", width: 1.5 }), zIndex: 2,
  });
  const search = new Feature();
  search.setId("search-radius");
  search.setStyle(new Style({
    fill: new Fill({ color: "rgba(35, 131, 74, 0.04)" }),
    stroke: new Stroke({ color: "#23834a", width: 2, lineDash: [8, 6] }), zIndex: 1,
  }));
  const source = new VectorSource();
  const layer = new VectorLayer({ source });
  layer.setZIndex(30);
  return {
    layer,
    update(position: LocationPosition | null, radiusMeters: number | null = DEFAULT_SEARCH_RADIUS_METERS, searchCenter?: Coordinates) {
      source.clear();
      const searchOrigin = searchCenter ?? position?.coordinates;
      if (searchOrigin && radiusMeters !== null) {
        search.setGeometry(circular([searchOrigin.longitude, searchOrigin.latitude], radiusMeters, 64).transform("EPSG:4326", "EPSG:3857"));
        source.addFeature(search);
      }
      if (!position || !isValidLocation(position)) return;
      const center = [position.coordinates.longitude, position.coordinates.latitude];
      marker.setGeometry(new Point(fromLonLat(center)));
      accuracy.setGeometry(circular(center, position.accuracyMeters, 64).transform("EPSG:4326", "EPSG:3857"));
      accuracy.setStyle(position.accuracyMeters <= MAX_VISIBLE_ACCURACY_METERS ? visibleAccuracyStyle : transparentAccuracyStyle);
      source.addFeatures([accuracy, marker]);
    },
    dispose() { source.clear(); layer.dispose(); source.dispose(); },
  };
}
