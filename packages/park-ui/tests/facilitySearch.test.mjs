import test from "node:test";
import assert from "node:assert/strict";
import { createFacilitySearch, SEARCH_DEBOUNCE_MS } from "../src/facilitySearch.ts";

const area = west => ({ kind: "viewport", bounds: { south: 36, north: 36.04, longitudeRanges: [{ west, east: west + .04 }] } });

test("viewport search debounces, cancels stale requests, and reuses the latest completed area", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const requests = [];
  const results = [];
  const search = createFacilitySearch({
    searchViewport: (bounds, types, signal) => new Promise(resolve => requests.push({ bounds, signal, resolve })),
  }, result => results.push(result));

  search.search(area(127));
  t.mock.timers.tick(399);
  assert.equal(SEARCH_DEBOUNCE_MS, 400);
  assert.equal(requests.length, 0);
  search.search(area(128));
  t.mock.timers.tick(400);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].bounds.longitudeRanges[0].west, 128);

  search.search(area(128));
  t.mock.timers.tick(400);
  assert.equal(requests.length, 1);
  search.search("moving");
  assert.equal(requests[0].signal.aborted, true);
  search.search(area(129));
  t.mock.timers.tick(400);
  requests[1].resolve([{ id: "new" }]);
  await Promise.resolve();
  requests[0].resolve([{ id: "old" }]);
  await Promise.resolve();
  assert.deepEqual(results.at(-1).facilities, [{ id: "new" }]);

  search.search("moving");
  search.search(area(129));
  assert.equal(results.at(-1).status, "ready");
  search.search(null);
  t.mock.timers.tick(400);
  assert.equal(requests.length, 2);
  assert.deepEqual(results.at(-1), { status: "limited", facilities: [] });
});
