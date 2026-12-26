import test from "node:test";
import assert from "node:assert/strict";
import { mapFacilityRow, mapFacilityRows, FACILITY_SELECT_COLUMNS } from "../src/facilityPolicy.ts";
import { needsEstimatedLocationNotice, ESTIMATED_RESTROOM_STATUSES } from "@map-apps/park-core";

const base = { latitude: 36.3, longitude: 127.4 };
const fixtures = {
  parks: { ...base, id: 1, park_name: "공원", data_status: "1차통과", location: "original-point" },
  public_restrooms: { ...base, local_gov_code: 1, management_id: 2, restroom_name: "화장실", coordinate_match_status: "기존 상태", matched_entrance_count: 2 },
  bike_storage: { ...base, id: 1, storage_name: "보관소", data_status: "1차통과", location: "original-point" },
  public_bike_stations: { ...base, source_key: "original-source", provider: "seoul_ddareungi", station_id: "1", station_name: "대여소", duplicate_review: "원본 검토 상태" },
  bike_stations_live: { ...base, provider: "daejeon_tashu", station_id: "1", station_name: "타슈", parking_count: 12, source_status: "active", source_updated_at: null, fetched_at: "2026-12-09T01:02:03+00:00" },
};

test("five tables retain their source and unique IDs", () => {
  const results = Object.entries(fixtures).map(([table, row]) => mapFacilityRow(table, row));
  assert.deepEqual(results.map(row => row.sourceTable), Object.keys(fixtures));
  assert.equal(new Set(results.map(row => row.id)).size, 5);
  assert.equal(results[1].type, "toilet");
  assert.equal(results[2].type, "bicycle-parking");
});

test("facility details map existing park types and public contact columns", () => {
  const park = mapFacilityRow("parks", { ...fixtures.parks, park_type: "근린공원" });
  const restroom = mapFacilityRow("public_restrooms", {
    ...fixtures.public_restrooms, phone_number: "042-000-0000", opening_hours: "상시", opening_hours_detail: "상시 ", category_name: "개방화장실",
  });
  const storage = mapFacilityRow("bike_storage", { ...fixtures.bike_storage, managing_phone: "042-000-0001" });
  assert.equal(park.parkType, "근린공원");
  assert.equal(restroom.contactPhone, "042-000-0000");
  assert.equal(restroom.restroomCategory, "개방화장실");
  assert.equal(restroom.type, "toilet");
  assert.ok(FACILITY_SELECT_COLUMNS.public_restrooms.split(",").includes("category_name"));
  assert.equal(restroom.openingHours, "상시");
  assert.equal(storage.contactPhone, "042-000-0001");
});

test("Seoul, Sejong, national use public stations; Tashu uses live rows only", () => {
  for (const provider of ["seoul_ddareungi", "sejong_eoulling", "national_standard"]) {
    assert.equal(mapFacilityRow("public_bike_stations", { ...fixtures.public_bike_stations, provider }).provider, provider);
    assert.equal(mapFacilityRow("bike_stations_live", { ...fixtures.bike_stations_live, provider }), null);
  }
  const excluded = Array.from({ length: 6 }, (_, i) => ({ ...fixtures.public_bike_stations, provider: "daejeon_tashu", station_id: String(i) }));
  assert.deepEqual(mapFacilityRows("public_bike_stations", excluded), []);
  assert.ok(mapFacilityRow("bike_stations_live", fixtures.bike_stations_live));
  assert.equal(mapFacilityRow("public_bike_stations", { ...fixtures.public_bike_stations, provider: "unknown" }), null);
});

test("station IDs are namespaced by table/provider and never joined", () => {
  const seoul = mapFacilityRow("public_bike_stations", fixtures.public_bike_stations);
  const sejong = mapFacilityRow("public_bike_stations", { ...fixtures.public_bike_stations, provider: "sejong_eoulling" });
  const tashu = mapFacilityRow("bike_stations_live", fixtures.bike_stations_live);
  assert.equal(new Set([seoul.id, sejong.id, tashu.id]).size, 3);
  assert.equal(tashu.stationId, seoul.stationId);
});

test("two estimated statuses pass unchanged; other and multiple entrance statuses remain intact", () => {
  for (const status of [...ESTIMATED_RESTROOM_STATUSES, "복수 출입구 원본 상태", "기존 상태"]) {
    const mapped = mapFacilityRow("public_restrooms", { ...fixtures.public_restrooms, coordinate_match_status: status, matched_entrance_count: 79 });
    assert.equal(mapped.coordinateMatchStatus, status);
    assert.equal(mapped.matchedEntranceCount, 79);
    assert.equal(mapped.sourceRecord.coordinate_match_status, status);
    assert.equal(needsEstimatedLocationNotice(status), ESTIMATED_RESTROOM_STATUSES.includes(status));
  }
  assert.equal(needsEstimatedLocationNotice(null), false);
});

test("all required Tashu fields survive including unavailable source timestamp", () => {
  const raw = fixtures.bike_stations_live;
  const result = mapFacilityRow("bike_stations_live", raw);
  for (const field of ["provider", "station_id", "station_name", "latitude", "longitude", "parking_count", "source_status", "source_updated_at", "fetched_at"]) {
    assert.deepEqual(result.sourceRecord[field], raw[field]);
    assert.ok(FACILITY_SELECT_COLUMNS.bike_stations_live.split(",").includes(field));
  }
  assert.equal(result.parkingCount, 12);
  assert.equal(result.sourceUpdatedAt, null);
  assert.equal(result.fetchedAt, raw.fetched_at);
});

test("parks and storage require approved rows and location; invalid coordinates never map", () => {
  for (const table of ["parks", "bike_storage"]) {
    assert.equal(mapFacilityRow(table, { ...fixtures[table], data_status: "검토 중" }), null);
    assert.equal(mapFacilityRow(table, { ...fixtures[table], location: null }), null);
  }
  for (const [table, row] of Object.entries(fixtures)) {
    for (const latitude of [null, 0, NaN, 91, "36.3"]) assert.equal(mapFacilityRow(table, { ...row, latitude }), null);
    for (const longitude of [null, 0, Infinity, 181]) assert.equal(mapFacilityRow(table, { ...row, longitude }), null);
  }
});
