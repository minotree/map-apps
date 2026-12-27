import test from "node:test";
import assert from "node:assert/strict";
import { destinationMapLinks, kakaoRouteLink, naverRouteLink, parseRouteResult, routeRequest } from "../src/routing.ts";

const facility = {
  name: "외부로 보내지 않을 시설명",
  roadAddress: " 서울시 테스트로 10 ",
  lotAddress: "서울시 테스트동 12-3",
  coordinates: { longitude: 127.02, latitude: 37.5 },
  userLocation: { coordinates: { longitude: 128.14, latitude: 36.21 } },
};
const origin = "https://dongnekok.mnuappstudio.com";

test("road address is the only search term across app and web links", () => {
  const query = encodeURIComponent(facility.roadAddress.trim());
  const desktop = destinationMapLinks(facility, origin, "desktop");
  assert.equal(desktop.kakao, `https://map.kakao.com/link/search/${query}`);
  assert.equal(desktop.naver, `https://map.naver.com/p/search/${query}`);

  for (const platform of ["android", "ios"]) {
    const links = destinationMapLinks(facility, origin, platform);
    assert.equal(links.kakao, `https://m.map.kakao.com/scheme/search?q=${query}&p=37.5,127.02`);
    assert.equal(links.naver, `nmap://search?query=${query}&appname=${encodeURIComponent(origin)}`);
  }
});

test("blank road address falls back to the lot address without using facility name or GPS", () => {
  const destination = { ...facility, roadAddress: "   " };
  const query = encodeURIComponent(facility.lotAddress);
  const desktop = destinationMapLinks(destination);
  assert.equal(desktop.kakao, `https://map.kakao.com/link/search/${query}`);
  assert.equal(desktop.naver, `https://map.naver.com/p/search/${query}`);
  const android = destinationMapLinks(destination, origin, "android");
  assert.equal(new URL(android.kakao).searchParams.get("q"), facility.lotAddress);
  assert.equal(new URL(android.naver).searchParams.get("query"), facility.lotAddress);
});

test("missing addresses use public coordinates without putting a facility name in the link", () => {
  const destination = { ...facility, roadAddress: null, lotAddress: null };
  const links = destinationMapLinks(destination, origin, "ios");
  assert.equal(links.kakao, `https://map.kakao.com/link/to/${encodeURIComponent("목적지")},37.5,127.02`);
  assert.deepEqual(Object.fromEntries(new URL(links.naver).searchParams), {
    lat: "37.5", lng: "127.02", name: "목적지", appname: origin,
  });
  const android = destinationMapLinks(destination, origin, "android");
  assert.equal(android.kakao, "https://m.map.kakao.com/scheme/look?p=37.5,127.02");
  assert.equal(android.naver, links.naver);
  const desktop = destinationMapLinks(destination, origin, "desktop");
  assert.equal(desktop.kakao, links.kakao);
  assert.equal(desktop.naver, "https://map.naver.com/");
  assert.equal(destinationMapLinks({ ...destination, coordinates: { longitude: 200, latitude: 37.5 } }), null);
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
