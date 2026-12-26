import test from "node:test";
import assert from "node:assert/strict";
import { getFacilityDetailItems, FACILITY_SOURCE_LABELS } from "../src/facilityPresentation.ts";

test("only actual facility details appear; missing fields are not invented",()=>{
 const result=getFacilityDetailItems({roadAddress:"도로",lotAddress:null,managingAgency:"기관",openingHours:null,amenities:[{label:"수리대",value:"Y"}]});
 assert.deepEqual(result,[{label:"도로명주소",value:"도로"},{label:"운영기관",value:"기관"},{label:"수리대",value:"Y"}]);
});
test("Tashu counts and both timestamps never appear on screen",()=>{
 const result=getFacilityDetailItems({sourceTable:"bike_stations_live",provider:"daejeon_tashu",roadAddress:null,lotAddress:null,managingAgency:null,openingHours:null,amenities:[],parkingCount:987654,fetchedAt:"2026-12-09T01:02:03Z",sourceUpdatedAt:"2026-12-08T01:02:03Z"});
 assert.deepEqual(result,[{label:"제공자",value:"대전 타슈"}]);assert.match(FACILITY_SOURCE_LABELS.bike_stations_live,/실시간 제공 아님/);
});
