import test from "node:test";
import assert from "node:assert/strict";
import { getDistance } from "ol/sphere.js";
import { createLocationFeatures } from "../src/locationFeatures.ts";

for (const [latitude, accuracyMeters] of [[36, 30], [60, 3000]]) {
  test(`accuracy and search radius stay independent at latitude ${latitude}`, () => {
    const features = createLocationFeatures();
    try {
      const center = [127, latitude];
      features.update({ coordinates: { longitude: center[0], latitude }, accuracyMeters, timestamp: 1 });
      const source = features.layer.getSource();
      assert.equal(source.getFeatures().length, 3);
      for (const [id, meters] of [["location-accuracy", accuracyMeters], ["search-radius", 2000]]) {
        const polygon = source.getFeatureById(id).getGeometry().clone().transform("EPSG:3857", "EPSG:4326");
        for (const vertex of polygon.getCoordinates()[0]) {
          assert.ok(Math.abs(getDistance(center, vertex) - meters) < 0.01);
        }
      }
      assert.equal(source.getFeatureById("search-radius").getStyle().getStroke().getLineDash().length, 2);
      const accuracy = source.getFeatureById("location-accuracy").getStyle();
      assert.equal(accuracy.getStroke().getLineDash(), null);
      const marker = source.getFeatureById("current-location").getStyle();
      assert.ok(marker.getZIndex() > accuracy.getZIndex());
    } finally { features.dispose(); }
  });
}

test("location updates replace marker geometry and clearing removes all location features", () => {
  const features = createLocationFeatures();
  try {
    for (const longitude of [127, 128]) {
      features.update({ coordinates: { longitude, latitude: 36 }, accuracyMeters: 50, timestamp: 1 });
      const marker = features.layer.getSource().getFeatureById("current-location");
      const point = marker.getGeometry().clone().transform("EPSG:3857", "EPSG:4326");
      assert.ok(Math.abs(point.getCoordinates()[0] - longitude) < 0.000001);
      const svg = decodeURIComponent(marker.getStyle().getImage().getSrc());
      assert.match(svg, /<circle cx="14" cy="14" r="12" fill="#DC2626" stroke="#fff" stroke-width="4"/);
      assert.match(svg, /<path d="M14 7a5\.5[^"]+Z" fill="#fff"/);
      assert.match(svg, /<circle cx="14" cy="12\.5" r="2" fill="#DC2626"/);
      assert.equal(features.layer.getSource().getFeatures().length, 3);
    }
    features.update(null);
    assert.equal(features.layer.getSource().getFeatures().length, 0);
  } finally { features.dispose(); }
});

test("accuracy area is transparent above 100 meters while the position pin stays visible", () => {
  const features = createLocationFeatures();
  try {
    const source = features.layer.getSource();
    const coordinates = { longitude: 127, latitude: 36 };
    for (const [accuracyMeters, visible] of [[10, true], [100, true], [101, false], [6042, false], [10, true]]) {
      features.update({ coordinates, accuracyMeters, timestamp: 1 });
      const accuracyStyle = source.getFeatureById("location-accuracy").getStyle();
      assert.equal(accuracyStyle.getFill().getColor(), visible ? "rgba(220, 38, 38, 0.18)" : "transparent");
      assert.equal(accuracyStyle.getStroke().getColor(), visible ? "rgba(220, 38, 38, 0.55)" : "transparent");
      assert.ok(source.getFeatureById("current-location").getStyle().getImage());
    }
  } finally { features.dispose(); }
});

test("GPS updates leave the initial search circle anchored and viewport mode removes it", () => {
  const features = createLocationFeatures();
  try {
    const position = { coordinates: { longitude: 128, latitude: 36 }, accuracyMeters: 50, timestamp: 1 };
    const origin = { longitude: 127, latitude: 36 };
    features.update(position, 2000, origin);
    const source = features.layer.getSource();
    const search = source.getFeatureById("search-radius").getGeometry().clone().transform("EPSG:3857", "EPSG:4326");
    assert.ok(Math.abs(getDistance([127, 36], search.getCoordinates()[0][0]) - 2000) < 0.01);
    features.update(position, null);
    assert.equal(source.getFeatureById("search-radius"), null);
    assert.equal(source.getFeatures().length, 2);
  } finally { features.dispose(); }
});
