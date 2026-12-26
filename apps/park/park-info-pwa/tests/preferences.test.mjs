import test from "node:test";
import assert from "node:assert/strict";
import { createBrowserParkPreferences } from "../src/adapters/browserParkPreferences.ts";

test("map view, filter and notice restore without persisting a GPS fix", () => {
  let value;
  const store = createBrowserParkPreferences(() => ({
    getItem: () => value,
    setItem: (_, data) => { value = data; },
  }));
  const view = { center: { longitude: 127.4, latitude: 36.3 }, zoom: 15 };
  store.save({ view, types: [], noticeVersion: 1, position: { accuracyMeters: 12, timestamp: 1 } });
  assert.deepEqual(JSON.parse(value), { view, types: [], noticeVersion: 1 });
  assert.deepEqual(store.load(), { view, types: [], noticeVersion: 1 });
  value = "{broken";
  assert.deepEqual(store.load(), {});
  assert.deepEqual(createBrowserParkPreferences(() => { throw new Error("blocked"); }).load(), {});
});
