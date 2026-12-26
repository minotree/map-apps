import Feature from "ol/Feature.js";
import Point from "ol/geom/Point.js";
import VectorSource from "ol/source/Vector.js";
import Cluster from "ol/source/Cluster.js";
import VectorLayer from "ol/layer/Vector.js";
import { Icon, Style, Text, Fill, Stroke, Circle } from "ol/style.js";
import { fromLonLat } from "ol/proj.js";
import { FACILITY_TYPES, type Facility, type FacilityType } from "@map-apps/park-core";

export const FACILITY_MARKER_COLORS: Record<FacilityType, string> = {
  park: "#23834a", toilet: "#2474d4", "bicycle-parking": "#d56b16", "public-bicycle": "#8049bd",
};
const ICON_PATHS: Record<FacilityType, string> = {
  park: '<path d="M16 5 9 14h4l-6 7h7v6h4v-6h7l-6-7h4Z"/>',
  toilet: '<circle cx="11" cy="9" r="2"/><circle cx="22" cy="9" r="2"/><path d="M8 13h6v8h-2v6h-2v-6H8Zm11 0h6l2 9h-4v5h-2v-5h-4Z"/>',
  "bicycle-parking": '<circle cx="9" cy="22" r="5"/><circle cx="24" cy="22" r="5"/><path d="m9 22 6-11 9 11H9l5-9h7m0-3h4m-11 1h-3" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round"/>',
  "public-bicycle": '<circle cx="9" cy="22" r="5"/><circle cx="24" cy="22" r="5"/><path d="m9 22 6-11 9 11H9l5-9h7m0-3h4m-11 1h-3" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round"/>',
};

export function facilityMarkerSvg(type: FacilityType, selected = false): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="38" viewBox="-3 -3 38 38"><circle cx="16" cy="16" r="17" fill="${selected ? '#202923' : '#fff'}"/><circle cx="16" cy="16" r="15" fill="${FACILITY_MARKER_COLORS[type]}"/><g fill="white">${ICON_PATHS[type]}</g></svg>`;
}

export function facilityMarkerImage(type: FacilityType, selected = false): string {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(facilityMarkerSvg(type, selected));
}

/** 유형별 군집으로 시설 색상을 유지한다. 여러 시설이 동일 좌표에 있어도 원본 ID는 유지한다. */
export function createFacilityMarkers() {
  let selectedId: string | null = null;
  const icons = new Map<string, Style>();
  const groups = FACILITY_TYPES.map(({ id: type }) => {
    const source = new VectorSource<Feature<Point>>();
    const cluster = new Cluster({ source, distance: 42 });
    const layer = new VectorLayer({
      source: cluster,
      style(feature) {
        const members = feature.get("features") as Feature<Point>[];
        const selected = members.some(member => member.getId() === selectedId);
        if (members.length === 1) {
          const key = `${type}:${selected}`;
          let style = icons.get(key);
          if (!style) {
            style = new Style({ image: new Icon({ src: facilityMarkerImage(type, selected), width: 34, height: 34 }), zIndex: selected ? 20 : 5 });
            icons.set(key, style);
          }
          return style;
        }
        return new Style({
          image: new Circle({ radius: 19, fill: new Fill({ color: FACILITY_MARKER_COLORS[type] }), stroke: new Stroke({ color: selected ? "#202923" : "#fff", width: selected ? 4 : 2 }) }),
          text: new Text({ text: String(members.length), fill: new Fill({ color: "#fff" }), font: "bold 13px sans-serif" }),
          zIndex: selected ? 20 : 10,
        });
      },
    });
    return { type, source, cluster, layer };
  });
  return {
    layers: groups.map(group => group.layer),
    update(facilities: readonly Facility[]) {
      for (const group of groups) {
        group.source.clear();
        const unique = new Map(facilities.filter(facility => facility.type === group.type).map(facility => [facility.id, facility]));
        group.source.addFeatures([...unique.values()].map(facility => {
          const feature = new Feature({ geometry: new Point(fromLonLat([facility.coordinates.longitude, facility.coordinates.latitude])), facility });
          feature.setId(facility.id);
          return feature;
        }));
      }
    },
    select(id: string | null) {
      selectedId = id;
      for (const group of groups) {
        group.layer.setZIndex(id !== null && group.source.getFeatureById(id) ? 20 : 5);
        group.layer.changed();
      }
    },
    dispose() {
      for (const group of groups) {
        group.cluster.setSource(null);
        group.layer.dispose(); group.cluster.dispose(); group.source.clear(); group.source.dispose();
      }
      icons.clear();
    },
  };
}
