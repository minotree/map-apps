# park-data

시설 조회 입력 계약, 실제 공개 컬럼에 맞춘 SELECT 컬럼 목록과 `mapFacilityRow`/`mapFacilityRows`를 제공한다.
`createFacilityRepository`는 각 호스트가 주입한 Supabase 클라이언트로 공개 SELECT를 실행한다. PWA가 환경변수·클라이언트를 소유하며 공통 패키지는 환경변수와 플랫폼 SDK를 읽지 않는다. DB 쓰기·migration은 없다.

기본 반경 2km의 위도·경도 경계를 서버 필터로 사용하고 250행씩 안정적인 기본키 순서로 읽는다. 구면 대권 거리로 반경 밖 행을 제외하고 출처별 ID로 중복 제거·거리순 정렬한다. 반경은 요청 계약에서 변경할 수 있으며 20km를 초과하면 거부한다. 기본 테이블별 20페이지 초과는 미완성 결과 대신 오류를 반환한다. 취소된 요청은 현재 페이지 이후 추가 조회를 중단한다.

- 공원/보관소: `data_status = '1차통과'`, `location IS NOT NULL`, 유효한 비영점 경위도.
- 화장실: 원본 매칭·출입구·좌표 출처 정보를 보존한다. 지정 후보 두 상태만 공통 상세의 추정 안내 대상이다.
- 서울/세종/전국 기준정보: public_bike_stations의 세 제공자만 사용한다. 이 테이블의 daejeon_tashu 6건은 제외한다.
- 타슈: bike_stations_live의 daejeon_tashu만 독립 사용한다. 테이블 간 station_id를 연결하지 않는다.
- ID는 테이블·제공자·원본 키로 구분한다. 중복 검토·좌표 상태를 임의로 정상 상태로 바꾸지 않는다.
- 타슈 parking_count·수집 시각·원본 갱신 시각은 모델에 보존하되 최신 사용자 지시에 따라 모두 UI에 표시하지 않는다.

2026-12-09 실제 공개 SELECT와 루트 mnu-map-schema.md로 컬럼을 확인했다. location은 공원·보관소의 geography이며 IS NOT NULL 품질 조건으로만 사용한다. 일반 latitude/longitude와 혼동하거나 geography GiST 인덱스가 경계 SELECT에 사용된다고 주장하지 않는다. 공개 메타데이터 API는 401이고 문서에 RPC·인덱스 정의가 없어 해당 정의와 운영 부하 검증은 별도 확인이 필요하다. DB·RLS·GRANT는 변경하지 않았다.
