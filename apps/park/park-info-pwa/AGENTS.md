# 동네콕 PWA 지침

- 패키지: `@map-apps/park-info-pwa`. PWA → 토스 → Android(Capacitor)를 고려하되 현재 구현은 React/Vite PWA뿐이다.
- 사용자 승인(2026-12-08)에 따라 동네콕는 UI·UX·화면·토큰·CSS·OpenLayers 지도까지 park 공통 패키지에서 공유한다. 루트의 플랫폼별 UI 독립 소유 규칙에 대한 동네콕 한정 예외다.
- PWA는 진입점·환경변수·브라우저/배포 설정과 향후 플랫폼 어댑터를 소유한다. 공통 패키지는 환경변수와 플랫폼 SDK를 직접 참조하지 않는다.
- VWorld 키는 기존 환경변수에서 전달한다. .env.local을 수정하거나 키·타일 요청 URL을 로그에 출력하지 않는다.
- GPS는 park-core의 LocationProvider 계약을 PWA 브라우저 어댑터로 구현해 공통 UI에 주입한다. 토스·Android는 같은 계약을 구현하며 공통 코드에서 SDK를 호출하지 않는다. 기본 검색 반경은 2,000m다.
- 위치 버튼을 누를 때만 조회·권한 확인을 시작한다. 거부 후 자동 재요청하지 않으며 설정에서 허용 후 사용자 재시도로 재개한다. 조회 성공 후 감시하고 재조회·오류·컴포넌트 종료 시 감시를 정리한다. 종료 후 늦은 조회 결과는 무시한다.
- 위치·정확도·시각은 메모리에서 사용한다. 주변 시설 공개 SELECT를 위해 GPS 중심의 위도·경도 검색 경계를 Supabase에 전송한다. 위치를 DB에 저장하는 코드·로컬 저장·앱 로그는 없으며 외부 서비스의 요청 로그 보존을 보장하지 않는다. 경로 탐색·계정 기능은 없다.
- 지도 렌더러: OpenLayers 10.10.0. 타일 제공자: VWorld Base WMTS. 기존 © VWorld 표시를 유지한다.
- 외부 전송: Supabase 공개 SELECT 검색 경계와 VWorld 지도 타일 요청만 사용한다. 타일 번호로 표시 지역이 전달될 수 있다. 오프라인 지도 저장은 하지 않는다.
- 정확도는 플랫폼의 추정치다. 파란 실선 정확도 반경과 초록 점선 검색 반경 2km를 별도로 표시하며 안전·측량 정확도를 보장하지 않는다.
- 브라우저 위치는 HTTPS 또는 보안 컨텍스트로 인정되는 localhost에서 사용한다. HTTP LAN 주소는 실제 기기 GPS 검증 주소로 사용하지 않는다. 실기기 GPS 허용·수신 확인은 별도 수행한다.
- VWorld 기존 사용 조건을 확대하지 않는다. 토스/Android 적용 전 제공자 약관·키의 플랫폼/Origin 제한·표시·캐시·쿼터를 다시 확인한다. 이번 작업은 이용 조건 재심사를 완료한 것으로 보지 않는다.
- 배포 대상·출시 담당자는 미정이다. 업로드·배포·계정·키 변경·커밋·푸시는 명시 승인 후 진행한다.
- 현재 Vite 웹 빌드이며 manifest/서비스 워커·설치 검증은 완료하지 않았다.
- 공공자전거 서울/세종/전국 기준정보는 public_bike_stations, 타슈는 bike_stations_live에서 독립 사용한다. 기준정보의 daejeon_tashu 6건은 제외하며 테이블 간 station_id를 연결하지 않는다.
- park-data 변환기는 원본 좌표/검토/매칭 상태를 보존한다. 지정 화장실 후보 두 상태만 추정 안내를 표시하고 다른 상태·복수 출입구를 재분류하지 않는다.
- 타슈 parking_count·fetched_at·source_updated_at은 모델에 보존하되 최신 사용자 지시에 따라 모두 화면에서 표시하지 않는다. 임의의 시각이나 수량으로 대체하지 않는다.
- 공통 안내는 park-ui에서 앱 진입 시 표시하고 헤더·공통 상세에서 다시 열 수 있다. 확인 이력은 저장하지 않으며 새 진입 때 다시 제공한다.
- PWA가 공개 키 클라이언트를 생성해 park-data 저장소를 주입한다. GPS 획득 후 기본 2km 경계 조회·페이지네이션·거리 필터·중복 제거를 수행하며 park-map의 유형별 군집/마커와 공통 필터·목록·상세를 연결한다. GPS/조회 오류는 지도 이용을 막지 않는다.
- 검색 반경은 ParkApp.radiusMeters 및 공통 검색 계약으로 변경할 수 있다. 검색 원과 안내도 같은 반경을 사용한다. GPS 갱신 중에는 한 번에 한 검색을 수행하고 대기 중인 좌표는 최신 값 하나만 사용한다. 목록/마커는 마지막 완료 검색 결과이며 갱신 중 상태를 표시한다.
- 실제 RPC·인덱스 정의는 공개 키로 확인하지 못했다. 현재는 일반 좌표 경계 SELECT를 사용하고 geography ST_DWithin RPC가 구현된 것으로 보고하지 않는다. DB 변경은 별도 승인 전 수행하지 않는다.

| Key | Value |
| --- | --- |
| 실행 위치 | `D:\DEV\map-apps` |
| 개발 서버 | `pnpm.cmd --filter @map-apps/park-info-pwa dev` (http://127.0.0.1:5173) |
| 타입 검사 | `pnpm.cmd --filter @map-apps/park-info-pwa typecheck` |
| 단위 검사 | `pnpm.cmd --filter @map-apps/park-info-pwa test` (Node 내장 테스트), 지도: `pnpm.cmd --filter @map-apps/park-map test` |
| 빌드 | `pnpm.cmd --filter @map-apps/park-info-pwa build` |
| 플랫폼 번들·배포 | 웹 dist 생성만 지원. 배포 미실행 |

실행 명령은 위 실행 위치에서 사용한다. 전체 PowerShell 예시는 루트 `docs/development.md`를 따른다.
