import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { createFacilityRepository } from "../src/facilityRepository.ts";

const center={latitude:36.3,longitude:127.4};
const request={center,radiusMeters:2000,types:["park","toilet","bicycle-parking","public-bicycle"]};
const base={...center, data_status:"1차통과",location:"point"};
const rows={
 parks:[{...base,id:1,park_name:"park"},{...base,id:1,park_name:"duplicate"},{...base,id:2,park_name:"outside circle",latitude:36.316,longitude:127.42}],
 public_restrooms:[{...base,local_gov_code:null,management_id:1,restroom_name:"toilet"}],
 bike_storage:[{...base,id:1,storage_name:"storage"}],
 public_bike_stations:[{...base,source_key:"seoul",provider:"seoul_ddareungi",station_id:"1",station_name:"public"},{...base,source_key:"legacy",provider:"daejeon_tashu",station_id:"1",station_name:"excluded"}],
 bike_stations_live:[{...base,provider:"daejeon_tashu",station_id:"1",station_name:"live",parking_count:17,fetched_at:"2026-12-09T00:00:00Z"}],
};
function mockClient({failure=false,duplicatePages=false}={}) {
 const calls=[];
 const client=createClient("https://unit-test.supabase.co","test-public",{auth:{persistSession:false},global:{fetch:async(input,init)=>{
  assert.equal(init.method,"GET");
  const url=new URL(input),table=url.pathname.split('/').pop();calls.push({table,params:url.searchParams});
  if(failure)return new Response(JSON.stringify({message:"denied"}),{status:403});
  const offset=Number(url.searchParams.get('offset')||0),limit=Number(url.searchParams.get('limit'));
  const data=duplicatePages?Array.from({length:limit},()=>rows.parks[0]):(rows[table]||[]).slice(offset,offset+limit);
  return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}});
 }}});
 return {client,calls};
}
test("five bounded, ordered table reads, pagination, IDs deduped and outside circle removed",async()=>{
 const {client,calls}=mockClient();
 const result=await createFacilityRepository(client,{pageSize:2}).searchNearby(request);
 assert.equal(result.facilities.length,5);
 assert.equal(new Set(result.facilities.map(x=>x.id)).size,5);
 assert.ok(result.facilities.every(x=>x.distanceMeters<=2000));
 assert.ok(!result.facilities.some(x=>x.name==='outside circle'||x.name==='excluded'));
 assert.equal(new Set(calls.map(x=>x.table)).size,5);
 assert.equal(calls.filter(x=>x.table==='parks').length,2);
 for(const call of calls){
  assert.ok(call.params.getAll('latitude').some(x=>x.startsWith('gte.')));
  assert.ok(call.params.getAll('longitude').some(x=>x.startsWith('lte.')));
  assert.ok(call.params.get('order'));assert.equal(call.params.get('limit'),'2');
 }
 assert.equal(calls.find(x=>x.table==='parks').params.get('data_status'),'eq.1차통과');
 assert.equal(calls.find(x=>x.table==='bike_storage').params.get('location'),'not.is.null');
 assert.ok(!calls.find(x=>x.table==='public_bike_stations').params.get('provider').includes('daejeon_tashu'));
 assert.equal(calls.find(x=>x.table==='bike_stations_live').params.get('provider'),'eq.daejeon_tashu');
 assert.equal(result.facilities.find(x=>x.sourceTable==='bike_stations_live').parkingCount,17);
});
test("filters skip unnecessary tables, empty results and no-type searches",async()=>{
 const {client,calls}=mockClient();const repository=createFacilityRepository(client);
 assert.deepEqual(await repository.searchNearby({...request,types:[]}),{facilities:[]});assert.equal(calls.length,0);
 await repository.searchNearby({...request,types:['toilet']});assert.equal(calls.length,1);
 assert.equal(calls[0].table,'public_restrooms');
});
test("permissions and page cap errors cannot masquerade as complete or empty results",async()=>{
 await assert.rejects(createFacilityRepository(mockClient({failure:true}).client).searchNearby(request),{reason:'query-failed'});
 await assert.rejects(createFacilityRepository(mockClient({duplicatePages:true}).client,{pageSize:2,maxPages:2}).searchNearby({...request,types:['park']}),{reason:'too-many'});
});
test("cancelled searches stop before the next page or table",async()=>{
 const {client,calls}=mockClient();await assert.rejects(createFacilityRepository(client).searchNearby(request,()=>true),{reason:'cancelled'});assert.equal(calls.length,0);
 await assert.rejects(createFacilityRepository(client,{pageSize:1}).searchNearby(request,()=>calls.length>0),{reason:'cancelled'});assert.equal(calls.length,1);
});

test("viewport uses exact bounds and returns deduplicated rows outside the GPS radius", async () => {
 const { client, calls } = mockClient();
 const repository = createFacilityRepository(client, { pageSize: 2 });
 const bounds = { south: 36.29, north: 36.32, longitudeRanges: [{ west: 127.39, east: 127.43 }] };
 const result = await repository.searchViewport(bounds, ["park"], new AbortController().signal);
 assert.deepEqual(result.map(facility => facility.name), ["duplicate", "outside circle"]);
 assert.equal(calls.length, 2);
 assert.deepEqual(calls[0].params.getAll("latitude"), ["gte.36.29", "lte.36.32"]);
 assert.deepEqual(calls[0].params.getAll("longitude"), ["gte.127.39", "lte.127.43"]);
 await assert.rejects(repository.searchViewport({ ...bounds, north: 38 }, ["park"], new AbortController().signal));
 assert.equal(calls.length, 2);
});
