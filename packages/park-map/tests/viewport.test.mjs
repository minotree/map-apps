import test from "node:test";
import assert from "node:assert/strict";
import { fromLonLat, transformExtent } from "ol/proj.js";
import { describeViewport } from "../src/viewport.ts";

test("viewport converts Mercator to geographic bounds, preserving date line crossings", () => {
  const extent = transformExtent([179.98, 36, 180.02, 36.04], "EPSG:4326", "EPSG:3857");
  const { bounds } = describeViewport(fromLonLat([180, 36.02]), 15, extent);
  assert.ok(Math.abs(bounds.south - 36) < 1e-8);
  assert.ok(Math.abs(bounds.north - 36.04) < 1e-8);
  assert.equal(bounds.longitudeRanges.length, 2);
  assert.ok(Math.abs(bounds.longitudeRanges[0].west - 179.98) < 1e-8);
  assert.ok(Math.abs(bounds.longitudeRanges[1].east + 179.98) < 1e-8);
});

test("wide or large-area viewports do not produce query bounds", () => {
  for (const extent of [[127, 36, 127.2, 36.02], [127, 36, 127.1, 36.08]]) {
    const projected = transformExtent(extent, "EPSG:4326", "EPSG:3857");
    assert.equal(describeViewport(fromLonLat([127, 36]), 12, projected).bounds, null);
  }
});
