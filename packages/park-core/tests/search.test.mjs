import test from "node:test";
import assert from "node:assert/strict";
import { distanceMeters, searchBounds, sortFacilities, validateSearch } from "../src/search.ts";

test("great-circle distances and 2km boundary", () => {
  const center = { latitude: 0, longitude: 0 };
  const degree = 180 / Math.PI / 6371008.8;
  assert.equal(distanceMeters(center, center), 0);
  assert.ok(Math.abs(distanceMeters(center, { latitude: 0, longitude: 2000 * degree }) - 2000) < 1e-7);
  assert.ok(distanceMeters(center, { latitude: 0, longitude: 2001 * degree }) > 2000);
  assert.ok(Math.abs(distanceMeters({latitude:36.3,longitude:127.4},{latitude:36.3,longitude:127.41}) - 896.2) < 1);
});
test("bounds contain circle at Korea, dateline and pole", () => {
  for (const center of [{latitude:36.3,longitude:127.4},{latitude:0,longitude:179.999},{latitude:89.999,longitude:0}]) {
    const bounds = searchBounds({center,radiusMeters:2000,types:[]});
    assert.ok(bounds.south <= center.latitude && bounds.north >= center.latitude);
    assert.ok(bounds.longitudeRanges.some(range => range.west <= center.longitude && range.east >= center.longitude));
  }
  assert.equal(searchBounds({center:{latitude:0,longitude:179.999},radiusMeters:2000,types:[]}).longitudeRanges.length,2);
});
test("invalid or excessive search cannot initiate a national download", () => {
  for (const radiusMeters of [0, -1, Infinity, 20001]) assert.throws(()=>validateSearch({center:{latitude:36,longitude:127},radiusMeters,types:[]}));
  assert.throws(()=>validateSearch({center:{latitude:91,longitude:127},radiusMeters:2000,types:[]}));
});
test("facility distance and ranking follow the GPS fix independently of the search center", () => {
  const facilities = [
    { id: "a", coordinates: { longitude: 127.03, latitude: 36 } },
    { id: "b", coordinates: { longitude: 127.07, latitude: 36 } },
  ];
  const nearEast = sortFacilities(facilities, { longitude: 127.06, latitude: 36 });
  assert.deepEqual(nearEast.map(facility => facility.id), ["b", "a"]);
  assert.ok(nearEast[0].distanceMeters > 890 && nearEast[0].distanceMeters < 910);
  assert.deepEqual(sortFacilities(facilities, { longitude: 127, latitude: 36 }).map(facility => facility.id), ["a", "b"]);
  assert.deepEqual(sortFacilities(facilities, undefined).map(facility => facility.distanceMeters), [null, null]);
});
