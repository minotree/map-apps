# 동네콕 PWA 진행 현황

## 팝업 닫기와 지도 버튼 배치 개선 (2026-12-26)

> 기준일 2026-12-26 (Asia/Seoul). 전체 3단계 중 구현·자동 검사·브라우저 모의 검증 1~2단계를 완료했다. 다음은 실제 iPhone·Android에서 외부 탭, 시트 스크롤, 지도 제스처와 버튼 간격을 확인하는 단계다.

| 단계 | 작업 | 상태 | 현재 결과 또는 재개 기준 |
| --- | --- | --- | --- |
| 1 | 외부 클릭 닫기·지도 버튼 배치 | 완료 | 빈 지도 탭으로 상세·목록을 닫고, 안내 바깥 탭은 확인 이력에 기록하지 않는다. GPS와 VWorld 출처 컨트롤을 같은 세로 영역에 배치했다. |
| 2 | 자동 검사·브라우저 모의 검증 | 완료 | 타입 검사, 단위 테스트 40개, 빌드, Git 공백 검사 통과. Edge Chromium의 모바일 3개 프로필과 PC 화면에서 닫기·전환 및 버튼 간격을 확인했다. |
| 3 | 실제 휴대전화 확인 | 미검증 | iPhone Safari와 Android Chrome에서 터치·스크롤·핀치와 출처 컨트롤을 확인한다. |

### 다음에 재개할 작업

1. 실제 기기에서 상세 시트와 목록, 위치정보 안내, VWorld 출처의 외부 탭 닫기와 지도 제스처를 확인한다.
2. 커밋·푸시·배포는 각각 별도 승인 후 진행한다.

## 지도 표시 영역 검색과 모바일 UI (2026-12-26)

> 기준일 2026-12-26 (Asia/Seoul). 전체 4단계 중 구현·자동 검사·브라우저 모의 검증 1~3단계 완료. 현재 실기기와 운영 연동은 미검증이며 다음은 iPhone과 Android에서 터치·권한·응답을 확인하는 작업이다.

| 단계 | 작업 | 상태 | 현재 결과 또는 재개 기준 |
| --- | --- | --- | --- |
| 1 | 화면 영역 검색·터치·상태 복원 구현 | 완료 | 공통 지도·저장소·UI에 구현하고 PWA 저장소 어댑터를 연결했다. |
| 2 | 자동 검사 | 완료 | 타입 검사, 단위 테스트 40개, 프로덕션 빌드, Git 공백 검사를 통과했다. |
| 3 | 모바일 브라우저 모의 검증 | 완료 | Edge Chromium의 Pixel 7·iPhone 13 프로필에서 모의 GPS·타일·시설 응답으로 드래그, 핀치, 마커 탭, 하단 시트, 확대 제한, 상태 복원을 확인했다. |
| 4 | 실제 휴대전화·운영 API 확인 | 미검증 | iPhone Safari와 Android Chrome의 터치·GPS 권한, 운영 VWorld·Supabase 지연 및 결과 밀도를 확인한다. |

- 이전 2km 고정 좌표 시험에서 시설 270~397개가 반환된 점을 참고해 화면 조회를 가로·세로 각각 10km와 외접 면적 추정치 64km²로 제한했다. 2km 원 면적의 약 5.1배가 상한이며, 긴 화면과 넓은 화면을 모두 제한한다. 250행과 테이블·경도 구간별 20페이지 한도는 유지한다.
- 표시 영역을 다시 조회할 때 400ms 디바운스·중복 억제·요청 취소를 적용했다. GPS 연속 갱신은 지도 중심과 조회를 변경하지 않으며 위치 표시와 직선거리를 갱신한다.
- 지도 중심·확대 수준, 유형 필터와 안내문 확인 버전을 로컬에서 복원한다. GPS 마커는 새 위치 획득 이후에만 표시한다.

### 다음에 재개할 작업

1. 실기기에서 다중 터치·권한 거부 및 허용·상세 닫기 후 지도 복귀를 확인한다.
2. 승인된 검증 환경에서 VWorld 타일과 Supabase 조회 지연·결과 밀도를 확인한다. 커밋·푸시·배포는 각각 별도 승인 후 진행한다.

## 실제 시설 데이터·지도 마커 연결 (2026-12-09)

> 기준일: 2026-12-09 (Asia/Seoul). 전체5단계 중 조사 가능한 범위·공통 구현·자동 검사·브라우저 통합검사 1~4 완료. 현재 실제기기 GPS와 RPC/인덱스 정의는 미검증이며 다음은 실환경·성능 확인이다.

| 단계 | 작업 | 상태 | 현재 결과 또는 재개 기준 |
| --- | --- | --- | --- |
| 1 | 스키마·공개 SELECT 조사 | 완료 | 루트 mnu-map-schema.md 및 다섯 테이블 실제 컬럼 확인. RPC/인덱스는 아래 미확인 항목으로 분리 |
| 2 | 공통 검색·마커·군집·필터·상세 연결 | 완료 | GPS 중심2km 경계 조회/거리필터/페이지네이션, 유형색·원형아이콘, 동일 결과 목록/필터/상세 |
| 3 | 타입·단위·빌드 검사 | 완료 | 공통4개/PWA 타입, 33 tests, Vite 프로덕션 빌드 통과 |
| 4 | 실제DB·타일 및 모의GPS 통합검사 | 완료 | 세 도시 고정 좌표 SELECT, Edge 실제 데이터397개·타일44개. 별도 모의 화면 동작 통과 |
| 5 | 실제GPS·RPC/인덱스·운영부하 확인 | 미검증 | 기기 권한 허용 후 수신, 읽기 전용 메타데이터와 운영 부하 추가 확인 필요 |

### 구현

- core: 검색 계약·대권 거리·검색 원을 포함하는 경계 계산. 기본2km이며 반경은20km 이하로 변경 가능하다. 날짜 변경선과 극지방 경계도 구분한다. 측량용 타원체 정확도를 보장하지 않는다.
- data: 호스트 주입 Supabase 클라이언트로 다섯 테이블 공개 SELECT. 위도·경도 경계 및 제공자/승인 조건을 서버 필터로 적용한다. 기본250행·테이블별20페이지, 고유키 순서, 페이지15초 제한. 상한 초과·조회 실패를 빈 결과나 완료로 처리하지 않는다.
- 행 변환 후 정확한 원 안에 있는 행만 구면 거리순으로 정렬한다. 테이블·제공자·원본ID로 중복 제거하고 동일 좌표/다른 출처의 station_id를 강제로 병합하지 않는다. 대전 타슈 기준정보6건 제외와 live 독립 출처 정책을 유지했다.
- schema상 화장실 management_id가 PK이고 local_gov_code는 nullable이므로 관리ID만으로 식별한다. 기존 지정 추정 후보 두 상태·다른 매칭/출입구 상태는 보존했다.
- map: 유형별 초록 나무/파랑 화장실/주황 보관소 자전거/보라 대여소 자전거 SVG를 직접 작성했다. 사용자 위치는 파랑이다. 선택 마커를 상위 레이어로 강조하고 유형별42px 군집을 사용한다. 동일 좌표 군집도 확대 및 목록에서 개별 선택할 수 있다. 시설 아이콘34px와12px 히트 허용으로 터치 영역을 확보했다.
- UI: 필터·목록·마커에 같은 visible 결과를 사용한다. GPS 재시도·시설 조회 재시도·빈 결과·로딩을 처리한다. GPS 연속 갱신은 한 번에 한 검색을 수행하며 대기 좌표는 최신 하나만 사용한다. 갱신 중에는 마지막 완료 결과를 유지한다.
- 상세는 실제 존재하는 시설 유형·주소·운영기관/시간·편의시설만 표시한다. 기존 공통 안내와 화장실 추정 안내를 재사용했다. 최신 지시에 따라 타슈 parking_count·fetched_at·source_updated_at은 모델에 보존하지만 화면에 모두 표시하지 않는다.
- PWA: 기존 환경변수로 클라이언트를 생성해 공통 저장소를 주입한다. 기존 workspace의 Supabase SDK2.117.2를 재사용했고 다른 앱·공통 패키지·버전을 변경하지 않았다.
- 개인정보 경계: GPS 원본은 메모리에서 사용하고 주변 검색 경계가 Supabase로 전송된다. 앱이 위치를 DB/로컬저장/로그에 기록하지 않으며 외부 서비스의 요청 로그 보존은 보장하지 않는다.

### 실제 데이터 검증 (고정 테스트 좌표)

실제GPS가 아닌 알려진 공공장소 좌표를 사용했다. 다섯 테이블의 공개 SELECT 및 변환이 모두 성공했다.

| 지역 | parks | public_restrooms | bike_storage | public_bike_stations | bike_stations_live | 2km 결과 합계 |
| --- | --- | --- | --- | --- | --- | --- |
| 대전 | 27 | 19 | 138 | 42 | 171 | 397 |
| 서울 | 48 | 33 | 60 | 129 | 0 | 270 |
| 세종 | 24 | 1 | 140 | 216 | 0 | 381 |

세 지역 합계16회 경계 SELECT로1,478행을 전송받았다. 전국76,898건 전체를 읽지 않았다. public_bike_stations에서 실제 다음 페이지가 발생했고 모든 최종 결과가2km 이내임을 확인했다. public_bike_stations의 daejeon_tashu는0건으로 제외되었다.

Edge에서 모의GPS 대전 좌표 + 실제Supabase + 실제VWorld를 연결했을 때 SELECT5회·전송527행·최종397개·타일44개 성공·페이지오류0이었다. 나머지 전송 행은 원 밖 필터 등으로 제외되었다.

### 검증 명령·결과

실행 위치: D:\DEV\map-apps.

| 명령 / 검사 | 최종 종료 코드 | 결과 |
| --- | --- | --- |
| pnpm.cmd install --offline --lockfile-only --filter @map-apps/park-info-pwa --filter @map-apps/park-data | 0 | park importer 연결만 갱신 |
| pnpm.cmd install --offline --frozen-lockfile --filter @map-apps/park-info-pwa --filter @map-apps/park-data | 0 | 실제 모듈 연결 |
| pnpm.cmd --filter '@map-apps/park-*' -r typecheck | 0 | 공통4개 + PWA 통과 |
| pnpm.cmd --filter '@map-apps/park-*' -r --if-present test | 0 | core3/data10/map5/ui2/PWA13 = 33 tests |
| pnpm.cmd --filter @map-apps/park-info-pwa build | 0 | 263 modules, JS729.81kB(gzip212.21), CSS10.42kB(gzip2.62), 메인 청크500kB 경고 |
| node .park-live-check.cjs (임시 검사, 정리 완료) | 0 | 실제DB 세 도시·거리·페이지·중복·출처 확인 |
| node .park-facilities-browser.cjs (임시 검사/화면, 정리 완료) | 0 | 실제DB/타일+모의GPS 및 별도 전체 모의UI 검사 |
| git diff --check / 금지 경로 diff / lockfile 비교 / UTF-8 검사 | 0 | 기존 fit·contracts/data/image-api·Cloudflare·Supabase·workspace yaml 변경 없음. 기존 importer·패키지 snapshot 보존. 신규 파일 BOM 없음 |

초기 단위 검사는 Node의 TypeScript strip 모드가 parameter property를 지원하지 않아 실패했고 일반 필드 선언으로 수정했다. 초기 브라우저 검사는 숨겨진 안내 제목까지 잡는 검사 선택자로 실패해 상세 제목 선택자를 수정한 후 통과했다. 최종 제품 코드의 타입·단위·빌드와 통합검사는 통과했다.

모의UI 검사는 마커 선택·추정 화장실 상세·군집 확대/개별 목록·필터와 목록 동시 변경·GPS 갱신·조회/위치 실패 재시도·빈 결과·타슈 수량/시각 비표시·320/390/1280px 가로 넘침 없음·페이지 오류0을 확인했다. 실제GPS 수신, 기기 정확도, Toss/Android 및 PWA 설치는 검증하지 않았다.

최종 로그에서 발견한 StrictMode의 Supabase 클라이언트 중복 생성 경고는 PWA 모듈 단일 초기화로 수정했다. 수정 후 PWA 타입·빌드(종료0)와 Edge 실제 시설 조회를 다시 확인해 397개·중복 경고0·페이지오류0(종료0)을 확인했다. 이 추가 검사에서 타일은 차단했고 기존 실제 타일44개 성공 검증과 구분한다.

### 미확인 사항·다음에 재개할 작업

1. HTTPS/localhost 실제기기에서 위치 권한을 허용하고 현재 위치·이동 갱신·검색·필터·상세를 확인한다.
2. mnu-map-schema.md에는 RPC·인덱스 정의가 없고 공개 메타데이터 API는401이었다. 읽기 전용으로 pg_indexes 및 관련 함수 정의·실행 계획을 확인할 자료가 필요하다. geography GiST가 일반좌표 SELECT에 사용된다고 주장하지 않는다. 현재 경계 SELECT는 실DB에서 성공했으며 DB 변경은 필요하지 않았다.
3. 운영 규모에서 일반좌표 경계 검색 성능과 페이지 상한을 확인한다. 인덱스/RPC 추가가 필요하면 별도 승인 후 검토하며 이번에는 생성하지 않았다.
4. 번들 크기 경고는 남아 있다. 커밋·푸시·배포·DB/RLS/GRANT 변경은 수행하지 않았다.

### 마무리 점검 (2026-12-09)

- 현재 상태표·검증 결과·다음 재개 위치·미검증 항목을 최종 확인했다. 소스 변경이 없어 이미 통과한 타입·33개 테스트·빌드는 반복하지 않았다.
- 최종 git diff --check는 종료0이며 금지 경로의 diff는 없다. 이전 작업의 미커밋 변경은 보존했다.
- 인수인계 대상은 park 공통4개 패키지·park-info-pwa·관련 구조/개발/진행 문서·workspace 연결 lockfile이다. 사용자 제공 mnu-map-schema.md와 기존 CSV는 수정하지 않았다. 환경 파일·키는 Git 작업 대상에서 제외한다.
- 임시 검사 파일·검증 서버는 정리했으며 스테이징·커밋·푸시·배포는 수행하지 않았다.

## 이전 이력 — 출처·안내 정책 단계

## 데이터 출처·위치정보 안내 정책 (2026-12-09)

> 기준일: 2026-12-09 (Asia/Seoul). 전체 4단계 중 조사·정책/UI 구현·자동/브라우저 검사 1~3 완료. 현재 실제 시설 조회·마커 선택 통합은 미구현이며 다음은 해당 흐름의 별도 범위 확정이다.

| 단계 | 작업 | 상태 | 현재 결과 또는 재개 기준 |
| --- | --- | --- | --- |
| 1 | 실제 컬럼·기존 조회·수집 구조 확인 | 완료 | 다섯 테이블 SELECT 성공. 기존 park-data 조회 없음, 저장소에 타슈 수집 코드 없음 |
| 2 | 공통 출처·모델·안내·상세 UI | 완료 | 타슈 독립 출처, 기준정보 6건 제외, 원본 상태 보존, 진입/재확인 안내, 두 시각 구분, parking_count 비표시 |
| 3 | 자동·브라우저 검사 | 완료 | 타입, 25 tests, 프로덕션 빌드, Edge 모의 데이터/GPS 검사 통과 |
| 4 | 실제 시설 조회·마커 선택 연결 | 미구현 | 기존 앱에 없는 흐름. 별도 조회 어댑터·반경/페이지네이션·검증 정책 확정 필요 |

### 구현·조사 결과

- core: Facility 모델·출처 테이블·고정 안내 문구·추정 위치 조건을 추가했다.
- data: 실제 컬럼 목록, mapFacilityRow/mapFacilityRows를 추가했다. 공원/보관소 승인·location 조건과 비영점 유효 경위도 검사, 자전거 제공자 제한을 적용한다.
- 기준정보는 seoul_ddareungi/sejong_eoulling/national_standard만 사용한다. daejeon_tashu 6건은 제외하고 live 테이블 타슈를 독립 사용한다. ID가 겹쳐도 테이블 간 병합하지 않는다.
- 화장실 coordinate_match_status·matched_entrance_count와 원본 필드를 보존한다. 지정된 3차/4차 후보만 안내하며 복수 출입구 데이터나 다른 상태를 재분류하지 않는다. 79건 원본 데이터는 변경하지 않았다.
- 타슈의 요청된 9개 원본 필드를 보존한다. 사용자 확인상 parking_count는 잔여 대여 가능 수량이나 현재 앱은 실시간이 아니므로 UI에서 사용하지 않는다. fetched_at과 source_updated_at은 별도 표시하며 없으면 정보 없음이다.
- UI: 공통 LocationNotice를 앱 진입 때 열고 헤더/FacilityDetails에서 재확인할 수 있다. 확인 이력은 저장하지 않는다. FacilityDetails 및 ParkApp.selection은 호스트가 선택 시설을 전달하는 구조다.
- 기존 Supabase SDK를 사용한 조사 SELECT에서 다섯 테이블 모두 200을 확인했다. 이전 조사 때 두 테이블 401이었던 원인은 확정하지 않았다. 이번에는 RLS·GRANT를 변경하지 않았다.
- 타슈 수집 코드는 저장소에서 발견되지 않았다. 원본 API 명세로 의미를 검증한 것은 아니며, 사용자 추가 지시를 반영해 parking_count 표시를 제거했다.
- 공개 기준정보 제공자/좌표상태 집계: 서울 2,789, 세종 729, 전국 1,334(available 1,179 + 원본좌표 미검증155), 타슈 기준정보6. live 타슈1,375는 official_unverified 상태다. 원본 상태를 보존하며 이 상태를 검증 완료로 바꾸지 않는다.

### 검증 결과

명령 실행 위치는 D:\DEV\map-apps다.

| 명령 / 검사 | 종료 코드 | 결과 |
| --- | --- | --- |
| 공개 키 SELECT 컬럼/제공자 조사 | 0 | DB 변경 없음. 키·환경변수 값·레코드 본문 출력 없음 |
| pnpm.cmd --filter '@map-apps/park-*' -r typecheck | 0 | core/data/map/ui/PWA 모두 통과 |
| pnpm.cmd --filter '@map-apps/park-*' -r --if-present test | 0 | 정책 data6 + UI3 + 지도3 + PWA GPS13 = 25 tests 통과 |
| pnpm.cmd --filter @map-apps/park-info-pwa build | 0 | 213 modules. JS500.26kB(gzip151.93), CSS9.05kB(gzip2.35). 메인 청크500kB 경고 있음 |
| node .park-policy-check.cjs (임시 파일, 정리 완료) | 최종 0 | Edge 헤드리스. 정확한 진입 문구·재열기/Escape·상세 안내·타슈 수량 비표시·시각 구분·추정/복수출입구 조건·GPS/지도·320/390/1280px 넘침 없음, 페이지 오류0 |
| git diff --check / 금지 경로 diff / UTF-8·공통 SDK 경계 검사 | 0 | 공백 오류 없음. 기존 fit·contracts/data/image-api·Cloudflare·Supabase·환경변수·CSV·lockfile 이번 추가 변경 없음 |

브라우저 최초 두 실행은 검사 코드의 .location-button 선택자가 확인/GPS 두 버튼을 선택해 종료1이었다. 역할과 버튼 이름으로 수정 후 같은 앱 코드에서 통과했다. 검증용 서버/임시 화면은 정리했다. 브라우저 시설·GPS·타일은 모의 데이터이며 실제 사용자 GPS·Toss/Android 실기기는 미검증이다.

### 다음에 재개할 작업

1. 실제 시설 조회·반경 제한·페이지네이션·마커 선택 연결 범위를 정한다. 조회 결과는 park-data 변환기를 거친 뒤 공통 UI에 주입한다.
2. 미검증 좌표와 공개/중복 정책은 별도 확정한다. 현재 live 타슈 official_unverified 등을 검증 완료로 표현하지 않는다.
3. API 실시간 서비스는 별도 요구 없이 추가하지 않는다. DB·RLS·GRANT 변경, 커밋·푸시·배포는 수행하지 않았다.

## 이전 이력 — GPS 단계

## GPS 현재 위치 기능 (2026-12-09)

> 기준일: 2026-12-09 (Asia/Seoul). 전체 4단계 중 구현·자동 검사·모의 GPS 브라우저 검증 1~3 완료. 현재 실제 GPS 수신은 미검증이며 다음은 사용자 권한 허용 후 실환경 확인이다.

| 단계 | 작업 | 상태 | 현재 결과 또는 재개 기준 |
| --- | --- | --- | --- |
| 1 | 공통 위치 계약·PWA 어댑터·지도·UI | 완료 | 위치/정확도/시각·정규 오류·조회/감시/종료. 버튼에서 요청 후 공통 화면으로 표시 |
| 2 | 타입·단위·프로덕션 빌드 | 완료 | 공통 4개와 PWA 타입, PWA 13 tests + 지도 3 tests 통과, Vite 빌드 |
| 3 | 모의 위치 Edge 브라우저 검사 | 완료 | 거부·실패·시간초과·재시도·위치 갱신·종료 후 콜백 무시·반경 구분·반응형, 페이지 오류 0 |
| 4 | 실제 GPS 수신·기기 검사 | 미검증 | HTTPS/localhost에서 사용자가 권한 허용 후 위치·정확도·이동 갱신 확인 |

- 현재 위치 버튼을 누를 때만 권한·조회 시작. 성공 후 중심 이동과 감시를 시작하며 감시 갱신 시 지도 중심을 강제로 계속 이동시키지 않는다.
- 재조회 시 기존 감시를 해제한다. 거부·조회 실패·감시 오류와 컴포넌트 종료 시 감시를 정리하고 늦은 콜백을 무시한다. 단발 조회 자체는 브라우저 취소 API가 없어 결과 무시로 처리한다.
- 정확도 반경은 파란 실선과 추정치 안내, 검색 2km는 초록 점선으로 표시한다. 위도 36도/60도, 정확도 30m/3km에서도 검색 2km가 독립 유지됨을 검사했다.
- 위치는 메모리에서만 사용한다. DB·로그·로컬 저장 없음. 지도 이동에 따른 VWorld 타일 요청 외 위치 전송 API를 추가하지 않았다.
- 토스/Android SDK·Supabase·주변 시설 조회·경로·광고·회원가입은 구현하지 않았다.

### 2단계 검증 결과

모든 명령 실행 위치: `D:\DEV\map-apps`.

| 명령 / 검사 | 종료 코드 | 결과 |
| --- | --- | --- |
| `pnpm.cmd install --offline --lockfile-only --filter @map-apps/park-info-pwa` | 0 | PWA의 core 직접 의존성 연결만 추가. 외부 의존성·버전 추가 없음 |
| `pnpm.cmd install --offline --frozen-lockfile --filter @map-apps/park-info-pwa` | 0 | 모듈 연결 |
| `pnpm.cmd --filter '@map-apps/park-*' -r typecheck` | 0 | core/map/ui/data/PWA 모두 통과 |
| `pnpm.cmd --filter @map-apps/park-info-pwa test` | 0 | 13 tests: 권한 거부·미지원·비보안·실패·시간초과·감시 갱신·감시 종료·늦은 콜백·재시도·잘못된 위치 |
| `pnpm.cmd --filter @map-apps/park-map test` | 0 | 3 tests: 반경 미터 거리·정확도/2km 독립·표시 스타일·마커 갱신·제거 |
| `pnpm.cmd --filter @map-apps/park-info-pwa build` | 0 | 209 modules. JS 496.15kB(gzip 150.17), CSS 7.68kB(gzip 2.09) |
| `node .park-gps-check.cjs` (작업용 임시 검사·정리 완료) | 0 | Edge 헤드리스. 타일·GPS 모의 응답. UI 거부/실패/재시도/갱신·늦은 조회/감시 종료·정확도30m/검색2000m·320/390/1280px 넘침 없음 |
| `git diff --check` / 금지 경로 diff·lockfile 범위·UTF-8 검사 | 0 | 기존 fit·contracts/data/image-api·Cloudflare·Supabase·workspace yaml 변경 없음. 신규 파일 BOM 없음 |

브라우저 검사의 첫 샌드박스 실행은 모든 assertion 통과 후 Edge 종료 대기가 정체되어 중단했다. 동일 검사를 승인된 샌드박스 밖에서 다시 실행해 정상 종료 0을 확인했다. GPS는 전부 모의 값이며 실제 사용자 위치를 수집하지 않았다. 검증 서버는 5183에서 실행 후 종료했다.

종료 수명주기 검사용 임시 harness는 지도 컨테이너 높이를 지정하지 않아 OpenLayers의 크기 0 경고가 있었다. 이 harness에서는 정리·늦은 콜백만 검사했고, 실제 PWA 페이지의 캔버스·상태·반응형과 지도 feature의 거리 검사는 별도로 통과했다.

### 다음에 재개할 작업

1. HTTPS/localhost의 일반 브라우저에서 현재 위치 버튼 → 권한 허용 → 실제 위치·정확도·이동 갱신을 확인한다. 권한 거부 시 지도 이용 유지와 설정 변경 후 재시도도 수동 확인한다.
2. 실제 GPS·백그라운드/복귀·PWA 설치·토스·Android 실기기·배포는 미검증이다. 토스/Android 착수 시 어댑터와 플랫폼 권한 정책을 별도 확정한다.
3. 이번 요청 범위 밖 기능과 커밋·푸시·배포는 수행하지 않았다.

## 이전 이력 — 1차 공통 아키텍처

아래는 당시 결과와 재개 지점을 보존한 기록이다. 현재 상태는 위 2단계를 따른다.

> 기준일: 2026-12-08 (Asia/Seoul)
> 전체 4단계. 공통 패키지 이전과 자동 검사·Edge 브라우저 검증 완료. 다음은 사용자의 실제 브라우저 확인이다.
> 이번 요청 범위 구현은 종료했으며 새 기능은 추가하지 않는다.

| 단계 | 작업 | 상태 | 현재 결과 또는 재개 기준 |
| --- | --- | --- | --- |
| 1 | 기존 화면·지도 공통 패키지 이전 | 완료 | core/map/ui/data 생성. PWA는 진입점·환경변수·플랫폼 설정 유지 |
| 2 | 타입·빌드·React·변경 범위 검사 | 완료 | 5개 타입 검사, Vite 빌드, 동일 React 런타임, lockfile 범위 검사 통과 |
| 3 | Edge 헤드리스 브라우저 검사 | 완료 | 실제 타일 12개 성공, 페이지 오류 0, 실패/성공 상태, 메뉴 4개, 390px 넘침 없음, 1280px 화면에서 앱 폭 1200px |
| 4 | 사용자 수동·플랫폼·출시 검증 | 미검증 | 수동 브라우저, PWA 설치/SW, 토스·Android·배포는 별도 범위 |

## 공통 아키텍처 구축 (2026-12-08)

- 이전 화면의 헤더·하단 시설 표시·초기 중심 127.5/36.5·줌 7·VWorld Base·출처·줌 컨트롤 위치를 유지했다.
- 타일 시작/성공/실패 이벤트로 상태 문구를 갱신한다. dispose 시 이벤트·ResizeObserver·지도 target·OpenLayers 리소스를 정리한다.
- CSS 색상을 공통 디자인 토큰으로 추출했다. React는 park-ui peerDependencies로 선언하고 개발 검사 버전도 PWA와 동일하게 유지했다.
- park-data는 향후 조회 입력 타입과 패키지 구성만 제공하며 SDK·DB 연결·조회는 구현하지 않았다.
- 인증키는 기존 PWA 환경변수에서 주입한다. 환경 파일을 읽거나 수정하지 않았고 키·타일 URL을 출력하지 않았다.
- 테스트 스크립트는 원래 없으며 새 단위 검사 스크립트는 추가하지 않았다.

### 실행 검증

모든 명령 실행 위치: `D:\DEV\map-apps`.

| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `node --version` / `pnpm.cmd --version` | 0 / 0 | 24.22.0 / 10.34.7 |
| `pnpm.cmd install --offline --filter '@map-apps/park-*'` | 1 | 비대화형 modules 확인 문제로 중단 |
| `pnpm.cmd install --offline --lockfile-only --filter '@map-apps/park-*'` | 0 | lockfile 갱신 성공 |
| `pnpm.cmd install --offline --frozen-lockfile --filter '@map-apps/park-*' --reporter=append-only` (PTY) | 0 | 의존성 연결 성공. 전체 modules 삭제 없이 완료 |
| `pnpm.cmd --filter '@map-apps/park-*' -r typecheck` | 최종 0 | core/data/map/ui/PWA 모두 통과. 최초 1은 이전 중 구문 오류로 수정 후 통과 |
| `pnpm.cmd --filter @map-apps/park-info-pwa build` | 최종 0 | 최초 1은 동일 구문 오류. 최종 171 modules, JS 407.48 kB(gzip 124.22), CSS 6.97 kB(gzip 1.91) |
| `pnpm.cmd --filter @map-apps/park-info-pwa list react react-dom --depth 10` | 0 | 19.0.0 단일 버전 |
| `pnpm.cmd --filter @map-apps/park-ui list react --depth 10` | 0 | 19.0.0. Node resolve/realpath 비교도 동일 런타임(true), 종료 0 |
| `pnpm.cmd --filter @map-apps/park-info-pwa dev` | 1 | 기존 5173 점유. 기존 프로세스는 유지 |
| `pnpm.cmd --filter @map-apps/park-info-pwa exec vite --host 127.0.0.1 --port 5183 --strictPort` | 정상 기동 후 수동 중단 1 | 검증 전용 서버 종료 완료 |
| `node .park-browser-check.cjs` (작업용 임시 스크립트, 정리 완료) | 0 | Edge 헤드리스 실제 타일·모의 성공·차단 실패·반응형 검사. 최초 샌드박스 타일 실패는 외부 접근 승인 후 재검증 성공 |
| lockfile 이전 상태 비교 (Python) | 0 | park importer 외 기존 importer·packages·snapshots 모두 보존 |
| `git diff --check` | 0 | 공백 오류 없음 |
| `git status --short` / 금지 경로 `git diff --name-only` | 0 | 기존 apps/fit·contracts/data/image-api·Cloudflare·Supabase·workspace yaml 변경 없음 |

### 다음에 재개할 작업

1. 사용자가 일반 브라우저에서 기존 화면과 지도 이동·확대/축소를 최종 확인한다.
2. 토스/Android 착수 시 실제 SDK·React 호환성·키 Origin/플랫폼 제한·권한과 플랫폼 어댑터를 별도 확정한다.
3. GPS·시설 검색·경로 탐색·Supabase 연결은 추가 요구와 데이터 정책 확정 후 진행한다.
4. 설치·서비스 워커·배포·출시 검증은 미실행이다. 커밋·푸시·외부 배포는 명시 승인 전 수행하지 않는다.
