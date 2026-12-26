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
      assert.equal(source.getFeatureById("location-accuracy").getStyle().getStroke().getLineDash(), null);
    } finally { features.dispose(); }
  });
}

test("location updates replace marker geometry and clearing removes all location features", () => {
  const features = createLocationFeatures();
  try {
    for (const longitude of [127, 128]) {
      features.update({ coordinates: { longitude, latitude: 36 }, accuracyMeters: 50, timestamp: 1 });
      const marker = features.layer.getSource().getFeatureById("current-location").getGeometry().clone().transform("EPSG:3857", "EPSG:4326");
      assert.ok(Math.abs(marker.getCoordinates()[0] - longitude) < 0.000001);
      assert.equal(features.layer.getSource().getFeatures().length, 3);
    }
    features.update(null);
    assert.equal(features.layer.getSource().getFeatures().length, 0);
  } finally { features.dispose(); }
});
