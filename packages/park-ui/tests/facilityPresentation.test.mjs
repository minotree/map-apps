import test from "node:test";
import assert from "node:assert/strict";
import { getFacilityDetailItems, getFacilityDetailType, FACILITY_SOURCE_LABELS } from "../src/facilityPresentation.ts";

test("duplicate addresses are removed and absent, unknown and installed amenities stay distinct",()=>{
 const result=getFacilityDetailItems({type:"bicycle-parking",roadAddress:"도로  10",lotAddress:"도로 10",managingAgency:"기관",openingHours:null,
   amenities:[{label:"수리대",value:"Y"},{label:"덮개",value:"N"},{label:"공기주입기",value:"미확인"},{label:"보관 가능 대수",value:"0"}]});
 assert.deepEqual(result.addresses,[{label:"도로명주소",value:"도로  10"}]);
 assert.deepEqual(result.information,[{label:"관리기관",value:"기관"},{label:"연락처",value:"미확인"}]);
 assert.deepEqual(result.amenities,[
   {label:"보관 가능 대수",value:"0대",state:"detail"},
   {label:"지붕",value:"없음",state:"absent"},
   {label:"공기주입기",value:"미확인",state:"unknown"},
   {label:"수리대",value:"있음",state:"present"},
 ]);
});

test("restroom detail uses official categories, safe contacts and normalized hours", () => {
 const facility={type:"toilet",roadAddress:null,lotAddress:null,amenities:[],managingAgency:"도봉구청 자원순환과",
   openingHours:"정시 · 09:00~18:00",restroomCategory:"개방화장실",contactPhone:"02-2091-3253"};
 assert.equal(getFacilityDetailType(facility),"개방화장실");
 assert.deepEqual(getFacilityDetailItems(facility).information,[
   {label:"운영시간",value:"09:00~18:00"},
   {label:"관리기관",value:"도봉구청 자원순환과"},
   {label:"연락처",value:"02-2091-3253",href:"tel:0220913253"},
 ]);
 for(const category of ["공중화장실","간이화장실","이동화장실"]) {
   assert.equal(getFacilityDetailType({...facility,restroomCategory:category}),category);
 }
 for(const category of [null,"", "공중화장��"]) {
   assert.equal(getFacilityDetailType({...facility,restroomCategory:category}),"공중화장실");
 }
 assert.deepEqual(getFacilityDetailItems({...facility,openingHours:"상시 · 상시",managingAgency:" 민간 ",contactPhone:"220913253.0"}).information,[
   {label:"운영시간",value:"상시"},
   {label:"관리기관",value:"미확인"},
   {label:"연락처",value:"미확인"},
 ]);
 assert.deepEqual(getFacilityDetailItems({...facility,type:"bicycle-parking",contactPhone:"0421234567"}).information.at(-1),
   {label:"연락처",value:"042-123-4567",href:"tel:0421234567"});
});
test("parks without contact data do not gain a contact row", () => {
 const facility={type:"park",roadAddress:null,lotAddress:null,amenities:[],openingHours:null,managingAgency:"공원관리소",contactPhone:null};
 assert.deepEqual(getFacilityDetailItems(facility).information,[{label:"운영기관",value:"공원관리소"}]);
});
test("Tashu counts and both timestamps never appear on screen",()=>{
 const result=getFacilityDetailItems({type:"public-bicycle",sourceTable:"bike_stations_live",provider:"daejeon_tashu",roadAddress:null,lotAddress:null,managingAgency:null,openingHours:null,amenities:[],parkingCount:987654,fetchedAt:"2026-12-09T01:02:03Z",sourceUpdatedAt:"2026-12-08T01:02:03Z"});
 assert.deepEqual(result,{addresses:[],information:[{label:"운영 서비스",value:"대전 타슈"}],amenities:[]});
 assert.match(FACILITY_SOURCE_LABELS.bike_stations_live,/실시간 제공 아님/);
});
