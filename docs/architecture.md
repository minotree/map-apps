# 구조 결정

## 2026-11-04 산책핏 운영자 1인 업무 흐름

산책핏의 현재 운영자는 한 명이며 같은 관리자가 현장에서 `fit-survey` PWA, 사무실에서 `fit-admin`
Windows 앱을 사용한다. `fit-app`은 일반 사용자의 공개 조회 전용 앱이다. 상세 제품 범위와 사진 흐름은
`docs/product-scope.md`를 정본으로 사용한다.

`fit-survey`는 지점 위치·전경·특이사항만 서버에 등록한다. 운동기구별 원본 사진은 산책핏 서버로 보내지
않고 스마트폰에 저장한 뒤 Google 포토를 통해 사무실로 수동 전달한다. `fit-admin`이 이 사진을 편집·검수해
기구 카탈로그와 지점별 설치 기구에 연결한다. Google 포토 API 연동은 현재 구조에 포함하지 않는다.

인증 사용자가 곧 관리자인 구조는 허용하지 않는다. 운영자가 한 명이어도 서버 관리 allowlist로 관리자 계정을
지정하고, 익명 사용자는 공개 지점·공개 설치 기구·공개 설명만 읽을 수 있게 한다.

## 2026-11-04 — 산책핏 leaf 경로와 패키지 이름

산책핏의 현재 구현 범위는 다음 네 leaf 앱과 두 공통 패키지로 이전한다. 두 공통 패키지는
2026-11-04에 이전했고, 네 leaf 경로는 아직 폴더 생성이나 구현 완료를 뜻하지 않는다.

| 역할 | leaf 경로 | workspace 패키지 이름 | 이전 원본 |
| --- | --- | --- | --- |
| 현장 조사 PWA | `apps/fit/fit-survey/fit-survey-pwa` | `@map-apps/fit-survey-pwa` | `D:\DEV\field-survey-pwa` |
| 관리자 Windows 앱 | `apps/fit/fit-admin/fit-admin-desktop` | `@map-apps/fit-admin-desktop` | `D:\DEV\walk_fit_admin` |
| 사용자 PWA | `apps/fit/fit-app/fit-app-pwa` | `@map-apps/fit-app-pwa` | `D:\DEV\t-walk-fit-map\apps\web` |
| 사용자 토스 앱 | `apps/fit/fit-app/fit-app-toss` | `@map-apps/fit-app-toss` | `D:\DEV\t-walk-fit-map\apps\toss` |
| 공통 데이터 계약 | `packages/contracts` | `@map-apps/contracts` | `D:\DEV\t-walk-fit-map\packages\contracts` |
| 사용자 공통 데이터 접근 | `packages/data` | `@map-apps/data` | `D:\DEV\t-walk-fit-map\packages\data` |

조사 앱은 Capacitor 의존성과 설정이 있어도 현재 확정된 배포 대상이 PWA이므로
`fit-survey-pwa`로 분류한다. Android/iOS 네이티브 프로젝트와 실기기 배포 범위가 확정되기 전에는
`fit-survey-mobile`을 만들지 않는다. 관리자는 Tauri 기반 Windows 앱이므로 `fit-admin-desktop`으로 분류한다.

`packages/data`는 현재 사용자 PWA와 토스 앱에서 함께 사용하는 공개 조회·매핑만 소유한다.
조사 등록과 관리자 승인·삭제·초기화 구현은 각 leaf 앱이 소유하며 공통 사용자 데이터 패키지에 넣지 않는다.

## 2026-11-04 — 산책핏 사용자 서비스 정본과 복구 원본

산책핏 제품군을 `map-apps`의 첫 통합 대상으로 정한다. 사용자 서비스의 이전 기준은
PWA·토스 미니앱·공통 계약·데이터 패키지가 함께 있는 `D:\DEV\t-walk-fit-map`으로 확정한다.
`D:\DEV\walk-fit-map`은 이전 대상과 자동 병합하지 않고 읽기 전용 복구 원본으로 보존한다.

통합 전 원본 저장소를 삭제하거나 덮어쓰지 않는다. `t-walk-fit-map`의 사용자 PWA와 토스 앱은
각각 독립 leaf 앱으로, 실제 두 앱이 함께 사용하는 순수 계약과 데이터 접근 코드만 루트
`packages/*`로 이전한다. 구체적인 파일 복사와 패키지 이름 변경은 별도 단계에서 검증하며 진행한다.

## 2026-11-04 — 도메인·제품·플랫폼 3단계 구조

지도 제품군은 단일 앱 이름 아래 플랫폼만 나뉘는 구조보다 더 깊은 업무 계층이 필요하다. 기본 leaf 앱 경로는 `apps/<도메인>/<제품>/<제품>-<플랫폼>`으로 정한다.

예를 들어 `fit` 도메인 아래 `fit-survey`, `fit-admin`, `fit-app` 제품을 두고, `fit-survey` 아래 `fit-survey-pwa`, `fit-survey-toss`, `fit-survey-mobile`, `fit-survey-desktop`을 둘 수 있다. 이 예시는 구조 계약이며 해당 앱 구현 완료를 뜻하지 않는다.

pnpm workspace는 `apps/*`, `apps/*/*`, `apps/*/*/*`을 인식한다. 제품이 얕은 구조로 충분하면 불필요한 중간 폴더를 만들지 않는다. leaf 패키지 이름은 `@map-apps/<제품>-<플랫폼>`으로 전역 고유하게 유지한다.

## 2026-11-04 — 플랫폼별 독립 소유

PWA, 토스, mobile, desktop은 각각 UI·라우팅·상태·플랫폼 SDK를 독립 소유한다. 다른 플랫폼 앱의 소스 파일을 상대 경로로 가져오지 않는다. 실제 두 앱 이상에서 공유되는 순수 계약이나 계산 규칙만 `packages/*`의 공개 export로 분리한다.

`-desktop`은 Tauri 기반 Windows 앱이다. 웹 프런트엔드와 Rust `src-tauri` 경계를 명확히 하고, capability·파일·쉘·네트워크 접근을 최소 권한으로 관리한다. Windows 번들, 코드 서명, 설치와 업데이트는 웹 빌드와 별도 검증한다.

## 2026-11-04 — 지도 제공자와 데이터 경계 선결

지도 UI 라이브러리 선택과 지도 데이터 제공자 선택은 별도 결정이다. 타일·지오코딩·경로 탐색·주소·경계·항공사진마다 라이선스, 출처 표시, 캐시·재배포, 요청 한도, 비용과 개인정보 조건을 확인한 뒤 연결한다.

사용자 위치와 조사 데이터의 수집·보존·동기화가 확정되기 전에는 백엔드나 오프라인 지도 저장소를 미리 만들지 않는다. API 키는 플랫폼 제한과 쿼터를 적용하고 관리자·서비스 역할 자격 증명은 클라이언트에 포함하지 않는다.

## 2026-11-04 — 문서 소유권

루트 문서는 전체 구조·공통 정책·교차 제품 일정을 관리한다. leaf 앱 생성 시 `AGENTS.md`는 제품·플랫폼 기준, `progress.md`는 구현·검증 이력의 단일 기준이 된다. 실제 명령과 실행 위치는 `docs/development.md`에 함께 기록한다.

## 2026-12-08 — 동네콕 공통 UI·지도 공유

사용자 명시 요청에 따라 동네콕는 PWA·토스·Android(Capacitor)에서 화면·UI/UX·스타일·디자인 토큰·지도까지 실제 park 공통 코드를 공유한다. 기존 플랫폼별 독립 UI 정책의 동네콕 한정 예외이며 산책핏 구조에는 적용하지 않는다. 현재 소비 앱은 PWA 하나이며 다른 플랫폼 구현·호환성은 미검증이다.

- `park-core`: WGS84 좌표, 시설 유형, 위치 제공자 인터페이스, 기본 반경 2,000m. React·브라우저·SDK 의존성 없음.
- `park-map → park-core + ol`: VWorld Base 타일, 지도 생성·중심/크기 제어, 타일 상태, 이벤트·ResizeObserver·지도 정리. 인증키는 외부 주입.
- `park-ui → park-map + park-core`: 화면·헤더·시설 메뉴·CSS·토큰. React는 peerDependency이며 개발 검사에만 동일 버전을 사용한다.
- `park-info-pwa → park-ui`: 진입점과 환경변수 조립. 공유 패키지의 공개 exports만 사용한다.
- `park-data → park-core`: 향후 데이터 어댑터 입력 계약만 제공. DB 연결·조회 미구현이며 PWA 런타임에 아직 연결하지 않는다.

공통 패키지는 source exports를 소비 앱 Vite가 번들링한다. 플랫폼별 위치·권한·수명주기 등 불가피한 기능만 향후 어댑터로 둔다. 현재 GPS나 플랫폼 SDK를 추가하지 않는다.

## 2026-12-09 — 동네콕 GPS 어댑터와 공통 위치 화면

2단계에서 위 1차 이전 범위에 GPS를 추가했다. `park-core`의 `LocationProvider`는 `getCurrentPosition(): Promise<LocationPosition>`과 `watchPosition(onPosition, onError): () => void`를 제공한다. 결과는 WGS84 좌표·정확도(m)·시각(ms)이며 오류는 권한 거부·획득 실패·시간 초과·미지원·비보안 환경으로 정규화한다. 반환된 종료 함수는 중복 호출에 안전하고 종료 이후 콜백을 전달하지 않는 계약이다.

PWA의 `src/adapters/browserLocationProvider.ts`만 Geolocation/Permissions API를 사용한다. 생성·앱 실행 시 프롬프트를 띄우지 않고 현재 위치 버튼에서 조회한다. 조회 성공 후 감시하며, 공통 UI의 `useLocation`이 요청 중복·재시도·이전 요청 결과 무시·감시 종료를 관리한다. 토스/Android 어댑터는 같은 계약을 구현하며 이번 작업에서 SDK를 추가하지 않았다.

`park-map`은 위치 마커·정확도 반경·검색 반경을 독립 feature로 관리한다. OpenLayers `circular`로 미터 단위 구면 원을 만든 후 EPSG:4326 → EPSG:3857로 변환한다. 위치 조회 성공 시 중심을 이동하고 감시 갱신 시 마커·두 반경만 갱신해 사용자의 지도 탐색을 유지한다. 정확도는 파란 실선, 검색 2km는 초록 점선과 텍스트 범례로 구분한다.

위치는 메모리에서만 사용하고 로그·저장소·서버로 보내지 않는다. 위치에 따라 이동한 화면의 VWorld 타일 요청은 해당 표시 지역을 드러낼 수 있다. 권한 거부·획득 실패는 지도 사용을 막지 않는다. 브라우저 단발 조회 자체에는 취소 API가 없어 종료 후 결과를 무시하며, 지속 감시는 `clearWatch`로 해제한다.

## 2026-12-09 — 동네콕 시설 출처와 위치정보 안내 정책

park-core는 공통 Facility 모델·출처 테이블·두 추정 좌표 상태·고정 안내 문구를 소유한다. park-data는 실제 공개 컬럼을 확인한 SELECT 컬럼 목록과 순수 행 변환기를 제공한다. 기존처럼 클라이언트 생성은 향후 PWA 등 호스트가 소유하며, 기존 @map-apps/data의 산책핏 저장소를 재사용하지 않는다.

서울 따릉이·세종 어울링·전국 표준은 public_bike_stations의 세 제공자만 사용한다. 이 테이블의 daejeon_tashu 6건은 변환 단계에서 제외한다. 타슈는 bike_stations_live의 daejeon_tashu를 독립 시설로 취급하며 다른 테이블 station_id와 연결하지 않는다. ID는 테이블·제공자·원본 키로 구분하고 원본 필드·좌표 상태·중복 검토 상태를 보존한다.

2026-12-09 사용자 확인에 따르면 parking_count는 잔여 대여 가능 수량이지만 현재 앱은 실시간이 아니므로 사용하지 않는다. 값은 모델과 원본에만 보존하며 상세 UI는 수집 시각과 원본 갱신 시각만 구분한다. 없는/잘못된 시각은 정보 없음으로 표시하고 한국 시간대를 명시한다.

park-ui의 LocationNotice는 진입 시 공통 문구를 표시하고 헤더·시설 상세에서 재확인할 수 있다. 플랫폼 SDK·환경변수·저장소에 의존하지 않는다. 지정 두 화장실 후보 상태만 추정 안내를 표시하며 다른 상태와 복수 출입구는 보존한다. FacilityDetails는 공통 상세 UI이고 ParkApp.selection으로 선택 시설을 받는다.

현재 실제 시설 조회·마커·선택 흐름은 미구현이다. 이번에는 DB를 SELECT로 확인하고 공통 변환·안내·상세 주입 경계를 구현했다. DB/RLS/GRANT 변경, 새 SDK·의존성, 임의 시설 목록은 추가하지 않았다.

## 2026-12-09 — 실제 시설 검색·공통 마커 연결

PWA는 기존 URL/공개 키로 Supabase 클라이언트를 생성해 park-data의 createFacilityRepository를 주입한다. SDK는 기존 workspace와 같은 2.117.2를 재사용한다. 공통 검색 계약은 park-core에 있고, 기본 반경2km·변경 가능한 radiusMeters(최대20km)를 사용한다. park-data의 기존 검색 입력 타입은 core 계약의 별칭으로 유지한다.

서버에는 latitude/longitude의 원 포함 경계만 보내고 기본250행씩 PK 순서로 SELECT한다. location은 공원·보관소의 geography이며 data_status='1차통과' 및 location IS NOT NULL 품질 조건으로만 사용한다. 일반 좌표와 geography를 혼용하지 않는다. 클라이언트에서 지구 평균 반경6371008.8m의 대권 거리로 원 밖 행을 제외한다. 이는 측량용 타원체 거리 보장이 아니다. 기본키/제공자/테이블로 중복 제거하며 같은 좌표나 같은 station_id만으로 다른 시설을 병합하지 않는다.

테이블별20페이지를 넘으면 일부 결과를 전체로 표시하지 않고 오류를 반환한다. GPS 연속 갱신은 한 검색을 완료한 뒤 최신 대기 좌표 하나를 조회한다. 요청 간400ms 대기, 페이지별15초 제한, 종료 후 다음 페이지/테이블 중단과 UI의 늦은 응답 무시를 적용한다. 갱신 중 지도와 목록은 마지막 완료 검색 결과를 유지한다.

park-map은 직접 작성한 SVG 나무/화장실/자전거 아이콘과 유형별 원형 색상을 사용한다(외부 아이콘 라이브러리 없음). 유형별42px 군집, 34px 아이콘과12px 히트 허용, 선택 강조를 제공한다. 군집 클릭은 확대와 군집 내 목록을 함께 제공해 동일 좌표도 개별 선택할 수 있다. 사용자 위치는 파랑이며 정확도 원과 서비스 검색 원은 독립이다.

park-ui는 하나의 visible 결과를 마커·필터·목록·상세에 사용한다. 실제 주소·기관·시간·편의시설이 있을 때만 표시하고 기존 안내·두 화장실 추정 조건은 재사용한다. 최신 사용자 지시에 따라 타슈 수량과 두 시각은 원본/모델에만 남기고 화면에서는 모두 숨긴다.

루트 mnu-map-schema.md에서 컬럼·PK·공원/보관소 공개 조건을 확인했다. 문서에는 RPC·인덱스 정의가 없고 공개 메타데이터 API는401이었다. 실제 RPC·인덱스 정의/대규모 부하는 미확인이다. 기존 공개 SELECT로 구현 가능해 신규 함수/인덱스/정책은 만들지 않았다. 운영 시 해당 정의와 일반 좌표 경계 검색 성능을 읽기 전용으로 추가 확인한다.

시설 검색을 위해 위치 중심에서 계산한 검색 경계가 Supabase로 전달된다. 원본 GPS를 저장하는 코드·로컬 저장·앱 로그는 없고, 외부 요청 로그 보존 여부는 별도 정책에 따른다. 실제GPS 권한 수신과 실DB 고정 좌표/모의GPS 검증을 구분한다.
