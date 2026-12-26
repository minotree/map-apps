import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { createBrowserLocationProvider } from "../src/adapters/browserLocationProvider.ts";
import { DEFAULT_SEARCH_RADIUS_METERS, isValidLocation } from "@map-apps/park-core";

const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
const originalSecure = Object.getOwnPropertyDescriptor(globalThis, "isSecureContext");
afterEach(() => {
  for (const [key, descriptor] of [["navigator", originalNavigator], ["isSecureContext", originalSecure]]) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  }
});

function setup({ secure = true, supported = true, permission = "granted", queryFails = false } = {}) {
  const calls = { get: 0, watch: 0, cleared: [] };
  let getSuccess, getError, watchSuccess, watchError;
  Object.defineProperty(globalThis, "isSecureContext", { configurable: true, value: secure });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {
    permissions: { query: async () => { if (queryFails) throw Error(); return { state: permission }; } },
    geolocation: supported ? {
      getCurrentPosition(success, error) { calls.get++; getSuccess = success; getError = error; },
      watchPosition(success, error) { calls.watch++; watchSuccess = success; watchError = error; return 42; },
      clearWatch(id) { calls.cleared.push(id); },
    } : undefined,
  } });
  return {
    calls,
    success: (position) => getSuccess(position), error: code => getError({ code }),
    update: position => watchSuccess(position), failWatch: code => watchError({ code }),
  };
}
const tick = () => new Promise(resolve => setImmediate(resolve));
const fix = (longitude = 127, accuracy = 30) => ({ coords: { longitude, latitude: 36, accuracy }, timestamp: 1000 });

test("creation does not request location; valid result retains accuracy and timestamp", async () => {
  const mock = setup();
  const provider = createBrowserLocationProvider();
  assert.equal(mock.calls.get, 0);
  const pending = provider.getCurrentPosition();
  await tick(); mock.success(fix());
  assert.deepEqual(await pending, { coordinates: { longitude: 127, latitude: 36 }, accuracyMeters: 30, timestamp: 1000 });
});

for (const [code, expected] of [[1, "permission-denied"], [2, "unavailable"], [3, "timeout"]]) {
  test(`normalizes browser error ${code}`, async () => {
    const mock = setup(); const pending = createBrowserLocationProvider().getCurrentPosition();
    const rejection = assert.rejects(pending, { code: expected });
    await tick(); mock.error(code); await rejection;
  });
}

for (const [config, code] of [[{ secure: false }, "insecure-context"], [{ supported: false }, "unsupported"], [{ permission: "denied" }, "permission-denied"]]) {
  test(`rejects ${code} before GPS request`, async () => {
    const mock = setup(config);
    await assert.rejects(createBrowserLocationProvider().getCurrentPosition(), { code });
    assert.equal(mock.calls.get, 0);
  });
}

test("denial does not repeatedly invoke geolocation when Permissions API is unavailable", async () => {
  const mock = setup({ queryFails: true }); const provider = createBrowserLocationProvider();
  const pending = provider.getCurrentPosition(); const rejection = assert.rejects(pending, { code: "permission-denied" });
  await tick(); mock.error(1); await rejection;
  await assert.rejects(provider.getCurrentPosition(), { code: "permission-denied" });
  assert.equal(mock.calls.get, 1);
});

test("watch updates position, stops once and ignores late callbacks", async () => {
  const mock = setup(); const positions = [];
  const stop = createBrowserLocationProvider().watchPosition(p => positions.push(p), () => assert.fail());
  await tick(); mock.update(fix()); mock.update(fix(128, 80));
  assert.equal(positions[1].coordinates.longitude, 128);
  assert.equal(positions[1].accuracyMeters, 80);
  stop(); stop(); mock.update(fix(129));
  assert.equal(positions.length, 2); assert.deepEqual(mock.calls.cleared, [42]);
});

test("watch can stop before asynchronous permission check completes", async () => {
  const mock = setup(); const stop = createBrowserLocationProvider().watchPosition(() => assert.fail(), () => assert.fail());
  stop(); await tick(); assert.equal(mock.calls.watch, 0);
});

test("watch error clears subscription and normalizes permission denial", async () => {
  const mock = setup(); const errors = [];
  const stop = createBrowserLocationProvider().watchPosition(() => assert.fail(), e => errors.push(e.code));
  await tick(); mock.failWatch(1); stop(); mock.failWatch(2);
  assert.deepEqual(errors, ["permission-denied"]); assert.deepEqual(mock.calls.cleared, [42]);
});

test("invalid coordinates and accuracy are rejected", async () => {
  const mock = setup(); const pending = createBrowserLocationProvider().getCurrentPosition();
  const rejection = assert.rejects(pending, { code: "unavailable" });
  await tick(); mock.success(fix(181, -1)); await rejection;
  assert.equal(isValidLocation({ coordinates: { longitude: 0, latitude: NaN }, accuracyMeters: 1, timestamp: 1 }), false);
  assert.equal(DEFAULT_SEARCH_RADIUS_METERS, 2000);
});

test("failed lookup can retry successfully", async () => {
  const mock = setup(); const provider = createBrowserLocationProvider();
  const pending = provider.getCurrentPosition(); const rejection = assert.rejects(pending, { code: "timeout" });
  await tick(); mock.error(3); await rejection;
  const retry = provider.getCurrentPosition(); await tick(); mock.success(fix());
  assert.equal((await retry).accuracyMeters, 30); assert.equal(mock.calls.get, 2);
});
