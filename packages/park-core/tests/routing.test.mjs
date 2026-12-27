import test from "node:test";
import assert from "node:assert/strict";
import { destinationMapLinks, kakaoRouteLink, naverRouteLink, parseRouteResult, routeRequest } from "../src/routing.ts";

test("destination links encode only the facility and required Naver app identifier", () => {
  const facility = { name: "공원 / A&B", roadAddress: " 서울시 테스트로 10 ", coordinates: { longitude: 127.02, latitude: 37.5 } };
  const origin = "https://dongnekok.mnuappstudio.com";
  const links = destinationMapLinks(facility, origin);
  assert.equal(links.kakao, "https://map.kakao.com/link/to/%EA%B3%B5%EC%9B%90%20%2F%20A%26B,37.5,127.02");
  const naver = new URL(links.naverApp);
  assert.equal(naver.hostname, "place");
  assert.deepEqual(Object.fromEntries(naver.searchParams), {
    lat: "37.5", lng: "127.02", name: facility.name, appname: origin,
  });
  const search = encodeURIComponent("서울시 테스트로 10 공원 / A&B");
  assert.equal(links.naverWeb, `https://map.naver.com/p/search/${search}`);
  assert.equal(links.kakaoSearch, `https://map.kakao.com/link/search/${search}`);
  assert.equal(links.kakaoApp, null);
  assert.equal(destinationMapLinks(facility).naverApp, null);
  assert.equal(destinationMapLinks({ ...facility, coordinates: { longitude: 140, latitude: 37.5 } }, origin).naverApp, null);
  const invalidCoordinates = destinationMapLinks({ ...facility, coordinates: { longitude: 37.5, latitude: 127.02 } }, origin);
  assert.equal(invalidCoordinates.kakao, links.kakaoSearch);
  assert.equal(invalidCoordinates.naverApp, null);
  assert.equal(invalidCoordinates.naverWeb, links.naverWeb);
});

test("Android app intents preserve destination coordinates and supply provider web fallbacks", () => {
  const facility = { name: "공원 #1", coordinates: { longitude: 127.02, latitude: 37.5 } };
  const origin = "https://dongnekok.mnuappstudio.com";
  const links = destinationMapLinks(facility, origin, "android");
  const [kakao, kakaoIntent] = links.kakaoApp.split("#Intent;");
  assert.equal(kakao, "intent://look?p=37.5,127.02");
  const kakaoWeb = "https://m.map.kakao.com/scheme/look?p=37.5,127.02";
  assert.equal(kakaoIntent, `scheme=kakaomap;package=net.daum.android.map;S.browser_fallback_url=${encodeURIComponent(kakaoWeb)};end`);
  const [naver, naverIntent] = links.naverApp.split("#Intent;");
  assert.equal(new URL(naver).hostname, "place");
  assert.deepEqual(Object.fromEntries(new URL(naver).searchParams), {
    lat: "37.5", lng: "127.02", name: facility.name, appname: origin,
  });
  assert.equal(links.naverWeb, `https://map.naver.com/p/search/${encodeURIComponent(facility.name)}`);
  assert.equal(naverIntent, `scheme=nmap;package=com.nhn.android.nmap;S.browser_fallback_url=${encodeURIComponent(links.naverWeb)};end`);
});

const point = (name, longitude, latitude = 37.5) => ({name, coordinates:{longitude,latitude}});
const plan = {profile:"foot-walking",start:point("출발",127),waypoints:[point("경/유",127.01)],destination:point("도착",127.02)};

test("routes preserve the order and coordinate axis without accepting extra or duplicate points", () => {
  assert.deepEqual(routeRequest(plan),{profile:"foot-walking",coordinates:[[127,37.5],[127.01,37.5],[127.02,37.5]]});
  assert.equal(routeRequest({...plan,start:null}),null);
  assert.equal(routeRequest({...plan,waypoints:[plan.start]}),null);
  assert.equal(routeRequest({...plan,waypoints:Array(6).fill(plan.waypoints[0])}),null);
  assert.equal(routeRequest({...plan,destination:point("오류",37.5,127)}),null);
});

test("external links pass every waypoint with provider-specific coordinates and limits", () => {
  assert.equal(kakaoRouteLink(plan),"https://map.kakao.com/link/by/walk/%EC%B6%9C%EB%B0%9C,37.5,127/%EA%B2%BD%2F%EC%9C%A0,37.5,127.01/%EB%8F%84%EC%B0%A9,37.5,127.02");
  const maxPlan={...plan,profile:"cycling-regular",waypoints:Array.from({length:5},(_, i)=>point(`경유 ${i+1}`,127.001+i*.001))};
  const nav=new URL(naverRouteLink(maxPlan,"https://dongnekok.mnuappstudio.com"));
  assert.equal(nav.href.split("?")[0],"nmap://route/bicycle");
  assert.equal(nav.searchParams.get("v5name"),"경유 5");
  assert.equal(nav.searchParams.get("v5lng"),String(maxPlan.waypoints[4].coordinates.longitude));
  assert.equal(nav.searchParams.get("appname"),"https://dongnekok.mnuappstudio.com");
  assert.equal(naverRouteLink({...plan,waypoints:[point("범위 밖",140)]},"app"),null);
  assert.equal(naverRouteLink(plan,""),null);
});

test("requires a valid Worker GeoJSON response, ordered leg metrics, and source", () => {
  const geojson={type:"FeatureCollection",features:[{type:"Feature",geometry:{type:"LineString",coordinates:[[127,37],[127.01,37]]}}]};
  const value={geojson,distanceMeters:1000,durationSeconds:520,segments:[{distanceMeters:1000,durationSeconds:520}],
    warnings:[{code:1,message:"note"}],source:{attribution:"ORS · OSM"}};
  assert.deepEqual(parseRouteResult(value,1)?.geojson.features[0].geometry.coordinates,[[127,37],[127.01,37]]);
  assert.equal(parseRouteResult(value,2),null);
  assert.equal(parseRouteResult({...value,source:{}},1),null);
  assert.equal(parseRouteResult({...value,durationSeconds:-1},1),null);
});
