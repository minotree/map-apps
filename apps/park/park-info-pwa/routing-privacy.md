# 동네콕 초기 출시 개인정보처리방침 반영 항목

## 초기 출시에서 처리하는 정보

| 기능과 시점 | 처리 정보와 전달 대상 |
| --- | --- |
| 사용자가 현재 위치를 요청 | 브라우저 위치 권한을 사용해 GPS 좌표와 정확도를 받아 지도, 주변 검색 및 시설 직선거리 표시에 사용한다. |
| 시설 검색 및 지도 표시 | 검색에 필요한 경위도 경계는 Supabase 시설 조회에 사용한다. VWorld에는 표시 영역에 해당하는 타일 요청이 발생한다. 기존 저장소 어댑터에는 마지막 지도 보기, 필터와 안내 확인 상태가 저장될 수 있다. |
| 카카오맵을 사용자가 선택 | 공개 도로명주소를 검색하고, 없으면 공개 지번주소를 검색한다. Android·iPhone에서 유효한 공개 시설 좌표가 있으면 카카오맵 모바일 웹 Scheme에 주소와 검색 중심을 전달한다. PC 또는 좌표가 유효하지 않은 주소 검색은 카카오맵 HTTPS 검색 링크를 사용한다. 주소가 없으면 기존 공개 시설 좌표 링크로 연결한다. [카카오맵 웹 URL](https://apis.map.kakao.com/web/guide/#mapurl) · [Android Scheme](https://apis.map.kakao.com/android_v2/docs/api-guide/urlscheme/) · [iOS Scheme](https://apis.map.kakao.com/ios_v2/docs/getting-started/urlscheme/) |
| 네이버지도를 사용자가 선택 | 앱과 웹에 공개 도로명주소를 전달하며, 없으면 공개 지번주소를 전달한다. Android·iPhone은 앱 Scheme과 PWA Origin을 사용한다. 앱 미설치 시 자동 웹 전환은 보장되지 않는다. PC는 HTTPS 웹 검색을 사용한다. 주소가 없으면 기존 동작대로 지원 범위 내 공개 시설 좌표를 앱 핀으로 전달하며 웹은 지도 홈을 연다. [네이버지도 앱 연계](https://guide.ncloud-docs.com/docs/application-maps-url-scheme-vpc) · [네이버 웨일 지원 답변](https://forum.whale.naver.com/topic/57381/) |

외부 지도 링크에 동네콕에서 받은 GPS 좌표, 시설명, 출발지, 경유지, 이동 수단을 포함하지 않는다. 현재 위치 조회와 경로 계획은 외부 지도에서 사용자 권한과 선택에 따라 진행한다. 동네콕이 길찾기 지점을 별도 서버 저장소나 로그에 기록하는 기능은 없다. 카카오맵과 네이버지도에서 처리하는 정보, 보유기간과 문의처는 각 지도 제공자의 정책을 확인해 운영 개인정보처리방침에 반영한다.

## ORS 활성화 이후에 반영할 항목

현재 PWA는 ORS 요청, Worker 길찾기 요청, Turnstile 스크립트 로딩과 토큰 검증을 실행하지 않는다. 기존 구현과 테스트를 보존한다. 향후 사용하려면 개인정보 처리 조건을 확인하고 PWA에 연계를 다시 연결한 뒤 별도 배포해야 한다.

- 활성화 시 경로 계산을 사용자가 요청하면 출발지·경유지·목적지 좌표와 이동 수단이 Cloudflare Worker를 거쳐 ORS(HeiGIT)에 전달된다. 현재 GPS 위치가 출발지인 경우 해당 좌표도 포함된다. Worker의 호출 제어 저장소에는 요청 시각과 일련번호를 기록한다.
- Invisible Turnstile은 부정 사용 방지 목적으로 IP 주소, TLS 지문, User-Agent, 사이트 키와 Origin 등의 신호를 처리할 수 있다. 활성화 전에 운영 개인정보처리방침에 [Turnstile Privacy Addendum](https://www.cloudflare.com/turnstile-privacy-policy/)을 참조한다. [Cloudflare 위젯 모드 조건](https://developers.cloudflare.com/turnstile/concepts/widget/)
- ORS에 제공하는 항목·목적, 보유 및 국외 처리, 문의처는 운영 조건과 [HeiGIT 서비스 약관](https://openrouteservice.org/terms-of-service/)을 확인한 뒤 게시한다.
