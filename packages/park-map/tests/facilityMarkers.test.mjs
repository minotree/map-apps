import test from "node:test";
import assert from "node:assert/strict";
import { FACILITY_MARKER_COLORS, facilityMarkerSvg, createFacilityMarkers } from "../src/facilityMarkers.ts";

test("shared circle markers use four distinct colors and selected styling",()=>{
 assert.equal(new Set(Object.values(FACILITY_MARKER_COLORS)).size,4);
 for(const type of Object.keys(FACILITY_MARKER_COLORS)){
  const svg=facilityMarkerSvg(type);assert.match(svg,/<circle/);assert.ok(svg.includes(FACILITY_MARKER_COLORS[type]));
  assert.notEqual(svg,facilityMarkerSvg(type,true));assert.ok(!svg.includes('http://localhost'));
 }
});
test("same-type nearby markers cluster; filters and repeated IDs update without leftovers",()=>{
 const markers=createFacilityMarkers();
 try{
  const facility={id:'a',type:'park',coordinates:{latitude:36.3,longitude:127.4}};
  markers.update([facility,facility,{...facility,id:'b'}]);
  const park=markers.layers[0].getSource();
  assert.equal(park.getSource().getFeatures().length,2);
  park.loadFeatures([-Infinity,-Infinity,Infinity,Infinity],10,'EPSG:3857');
  assert.equal(park.getFeatures().length,1);assert.equal(park.getFeatures()[0].get('features').length,2);
  markers.select('a');assert.equal(markers.layers[0].getZIndex(),20);
  markers.select(null);assert.equal(markers.layers[0].getZIndex(),5);
  markers.update([]);assert.equal(park.getSource().getFeatures().length,0);
 }finally{markers.dispose()}
});
