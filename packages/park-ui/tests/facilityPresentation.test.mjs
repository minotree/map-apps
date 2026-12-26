import test from "node:test";
import assert from "node:assert/strict";
import { getFacilityDetailItems, FACILITY_SOURCE_LABELS } from "../src/facilityPresentation.ts";

test("duplicate addresses are removed and absent, unknown and installed amenities stay distinct",()=>{
 const result=getFacilityDetailItems({type:"bicycle-parking",roadAddress:"도로  10",lotAddress:"도로 10",managingAgency:"기관",openingHours:null,
   amenities:[{label:"수리대",value:"Y"},{label:"덮개",value:"N"},{label:"공기주입기",value:"미확인"},{label:"보관 가능 대수",value:"0"}]});
 assert.deepEqual(result.addresses,[{label:"도로명주소",value:"도로  10"}]);
 assert.deepEqual(result.information,[{label:"관리기관",value:"기관"}]);
 assert.deepEqual(result.amenities,[
   {label:"보관 가능 대수",value:"0대",state:"detail"},
   {label:"지붕",value:"없음",state:"absent"},
   {label:"공기주입기",value:"미확인",state:"unknown"},
   {label:"수리대",value:"있음",state:"present"},
 ]);
});
test("Tashu counts and both timestamps never appear on screen",()=>{
 const result=getFacilityDetailItems({type:"public-bicycle",sourceTable:"bike_stations_live",provider:"daejeon_tashu",roadAddress:null,lotAddress:null,managingAgency:null,openingHours:null,amenities:[],parkingCount:987654,fetchedAt:"2026-12-09T01:02:03Z",sourceUpdatedAt:"2026-12-08T01:02:03Z"});
 assert.deepEqual(result,{addresses:[],information:[{label:"운영 서비스",value:"대전 타슈"}],amenities:[]});
 assert.match(FACILITY_SOURCE_LABELS.bike_stations_live,/실시간 제공 아님/);
});
