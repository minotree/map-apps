# 개발·실행·Git 명령어

이 문서는 `map-apps`의 실제 PowerShell 실행 명령을 관리한다. 명령에는 실행 위치를 반드시 명시하고, 새 앱·서버·포트·플랫폼 번들·배포 흐름을 추가할 때 루트 스크립트와 관련 문서를 같은 변경에서 갱신한다.

## 공통

실행 위치: `D:\DEV\map-apps`

```powershell
Set-Location -LiteralPath 'D:\DEV\map-apps'

# 최초 lockfile 생성
pnpm.cmd install

# lockfile 생성 이후 재현 설치
pnpm.cmd install --frozen-lockfile

# 존재하는 leaf 패키지 스크립트만 재귀 실행
pnpm.cmd typecheck
pnpm.cmd test
pnpm.cmd build

# 변경 확인
git status
git diff --check
```

## 산책핏 사용자 PWA

| Key | Value |
| --- | --- |
| 실행 위치 | `D:\DEV\map-apps` |
| 개발 서버 | `pnpm.cmd dev:fit-app:pwa` → `http://127.0.0.1:5173` |
| 타입 검사 | `pnpm.cmd typecheck:fit-app:pwa` |
| 단위 검사 | `pnpm.cmd test:fit-app:pwa` |
| lint | `pnpm.cmd --filter @map-apps/fit-app-pwa lint` |
| 빌드 | `pnpm.cmd build:fit-app:pwa` |
| E2E | `pnpm.cmd --filter @map-apps/fit-app-pwa exec playwright test` |
| 미리보기 | `pnpm.cmd --filter @map-apps/fit-app-pwa preview` → 기본 Vite preview 주소 |
| Cloudflare Pages 배포 | 미구성. 프로젝트·도메인·환경변수 확정과 사용자 승인 후 추가 |

## 산책핏 사용자 토스 미니앱

| Key | Value |
| --- | --- |
| 실행 위치 | `D:\DEV\map-apps` |
| 개발 서버 | `pnpm.cmd dev:fit-app:toss` → `http://127.0.0.1:5174/home` |
| 타입 검사 | `pnpm.cmd typecheck:fit-app:toss` |
| 단위 검사 | `pnpm.cmd test:fit-app:toss` |
| lint | `pnpm.cmd --filter @map-apps/fit-app-toss lint` |
| 브라우저 E2E | `pnpm.cmd --filter @map-apps/fit-app-toss test:e2e` |
| 웹·AIT 번들 생성 | `pnpm.cmd build:fit-app:toss` |
| `.ait` 생성 위치 | `D:\DEV\map-apps\apps\fit\fit-app\fit-app-toss\walk-fit-map.ait` |
| 콘솔 토큰 등록 | `Set-Location -LiteralPath 'D:\DEV\map-apps\apps\fit\fit-app\fit-app-toss'` 후 `pnpm.cmd exec ait token add walk-fit-map`; 승인·대화형 입력 필요 |
| 테스트 업로드 | 같은 앱 폴더에서 `pnpm.cmd exec ait deploy --profile <프로필> --location ./walk-fit-map.ait -m "<변경 내용>"`; 사용자 승인 필요 |
| 공개 검토·출시 | 콘솔에서 별도 사용자 승인 후 진행 |

## 산책핏 현장 조사 PWA

| Key | Value |
| --- | --- |
| 실행 위치 | `D:\DEV\map-apps` |
| 개발 서버 | `pnpm.cmd dev:fit-survey:pwa` → `http://127.0.0.1:5175` |
| 타입 검사 | `pnpm.cmd typecheck:fit-survey:pwa` |
| 단위 검사 | `pnpm.cmd test:fit-survey:pwa` |
| lint | `pnpm.cmd --filter @map-apps/fit-survey-pwa lint` |
| Cypress E2E | 개발 서버 실행 후 `pnpm.cmd --filter @map-apps/fit-survey-pwa test.e2e` |
| 빌드 | `pnpm.cmd build:fit-survey:pwa` |
| 미리보기 | `pnpm.cmd --filter @map-apps/fit-survey-pwa preview` → `http://127.0.0.1:4175` |
| Cloudflare 배포 | `pnpm.cmd --filter @map-apps/fit-survey-pwa run deploy` → `https://walk-fit-survey.minotree0902.workers.dev` |

## 산책핏 관리자 Windows desktop

| Key | Value |
| --- | --- |
| 실행 위치 | `D:\DEV\map-apps` |
| 프런트엔드+이미지 서버 | `pnpm.cmd dev:fit-admin:desktop` → `http://127.0.0.1:5176` |
| 프런트엔드만 | `pnpm.cmd --filter @map-apps/fit-admin-desktop exec vite` → `http://127.0.0.1:5176` |
| 타입 검사 | `pnpm.cmd typecheck:fit-admin:desktop` |
| 단위 검사 | `pnpm.cmd test:fit-admin:desktop` |
| lint | `pnpm.cmd --filter @map-apps/fit-admin-desktop lint` |
| 웹 빌드 | `pnpm.cmd build:fit-admin:desktop` |
| Rust 검사 | `pnpm.cmd --filter @map-apps/fit-admin-desktop exec cargo check --manifest-path src-tauri/Cargo.toml` |
| Tauri 개발 | `pnpm.cmd --filter @map-apps/fit-admin-desktop tauri:dev` |
| Windows 번들 | `pnpm.cmd --filter @map-apps/fit-admin-desktop tauri:build` |
| Windows 결과 | 앱 폴더의 `src-tauri\target\release`와 `src-tauri\target\release\bundle` |
| Python 환경 생성 | `Set-Location -LiteralPath 'D:\DEV\map-apps\apps\fit\fit-admin\fit-admin-desktop'` 후 `python -m venv .venv-images`, `.venv-images\Scripts\python.exe -m pip install -r image-service\requirements.txt` |
| Python 모델 준비 | 같은 앱 폴더에서 `.venv-images\Scripts\python.exe image-service\prepare_models.py` |
| Python 검사 | 같은 앱 폴더에서 `.venv-images\Scripts\python.exe -m unittest discover -s image-service -p "test_*.py" -v` |
| 코드 서명 | 미구성. 인증서·서명 방식 확정과 사용자 승인 후 실행 |
| 설치·업데이트·배포 | 번들·서명 이후 별도 검증 및 승인 단계 |

## 앱 명령 추가 형식

| Key | Value |
| --- | --- |
| 실행 위치 | `D:\DEV\map-apps` |
| 개발 서버 | `pnpm.cmd dev:<제품>:<플랫폼>` → 실제 주소 |
| 타입 검사 | `pnpm.cmd --filter @map-apps/<제품>-<플랫폼> typecheck` |
| 단위 검사 | `pnpm.cmd --filter @map-apps/<제품>-<플랫폼> test` |
| 빌드 | `pnpm.cmd --filter @map-apps/<제품>-<플랫폼> build` |

위 명령은 형식 예시이므로 실제 패키지와 루트 스크립트를 만든 뒤에만 사용한다.

## 플랫폼별 추가 기록

- PWA: Vite 개발·미리보기, 서비스 워커, Cloudflare 등 실제 정적 배포 명령과 포트.
- 토스: Devtools, `.ait` 생성, 앱 폴더에서의 `npx ait token add`·`npx ait deploy`, appName·승인·QR 실기기 상태.
- mobile: 웹 빌드, Capacitor sync, Android/iOS 빌드와 실기기 검증을 분리.
- desktop: 프런트엔드 dev/build, `cargo check`·`cargo test`, Tauri dev/build, Windows 번들 경로, 서명·설치·업데이트 검증을 분리.

## 산책핏 이미지 Worker

| Key | Value |
| --- | --- |
| 실행 위치 | `D:\DEV\map-apps` |
| 로컬 개발 | `pnpm.cmd dev:fit-images:worker` |
| 타입 검사 | `pnpm.cmd --filter @map-apps/fit-images-worker typecheck` |
| 단위 검사 | `pnpm.cmd --filter @map-apps/fit-images-worker test` |
| 번들 검사 | `pnpm.cmd build:fit-images:worker` — `wrangler deploy --dry-run`, 실제 배포 없음 |
| 실제 배포 | `pnpm.cmd --filter @map-apps/fit-images-worker deploy` — 계정·버킷·변수 확정과 사용자 승인 필요 |

## Supabase 읽기 전용 감사

| Key | Value |
| --- | --- |
| 실행 위치 | Supabase 대시보드의 `walk_fit` 프로젝트 → SQL Editor |
| 감사 SQL | `D:\DEV\map-apps\supabase\audit-baseline.sql` 전체 내용 |
| 단일 결과 export | 여러 SELECT 중 마지막 결과만 보이면 `D:\DEV\map-apps\supabase\audit-baseline-export.sql` 전체 내용 실행 |
| 조회 범위 | 대상 테이블 메타데이터, 함수·권한·RLS, 트리거·뷰, 버킷·Storage 정책, 관련 확장 |
| 제외 범위 | 업무 데이터 행, `auth.users`, 비밀값, DDL·DML 실행 |
| 결과 전달 | 각 결과를 CSV로 내려받거나 비밀값 없는 텍스트로 저장. 저장 파일은 검토 전 Git에 추가하지 않음 |

## 새 앱 추가 시

1. 도메인·제품·플랫폼과 leaf 경로를 확정한다.
2. 실제 package name과 포트가 기존 앱과 충돌하지 않는지 확인한다.
3. leaf 앱의 `package.json`, `AGENTS.md`, `progress.md`를 함께 만든다.
4. 루트 `package.json`에 대상을 드러내는 스크립트를 추가한다.
5. 이 문서에 실행 위치·전체 명령·주소·검증 상태를 기록한다.
6. 지도 제공자·키·데이터 전송·캐시·라이선스·출처 표시를 앱 문서에 기록한다.

## 동네콕 PWA (2026-12-08)

아래 명령은 프로젝트 루트에서 실행한다. 기본 개발 주소는 http://127.0.0.1:5173 이며, 기존 프로세스가 점유하면 종료하지 말고 별도 검증 포트를 사용한다.

```powershell
Set-Location -LiteralPath 'D:\DEV\map-apps'
pnpm.cmd dev:park-info:pwa
pnpm.cmd typecheck:park-info:pwa
pnpm.cmd build:park-info:pwa
```

공통 패키지 4개와 PWA의 타입 검사:

```powershell
Set-Location -LiteralPath 'D:\DEV\map-apps'
pnpm.cmd --filter '@map-apps/park-*' -r typecheck
```

5173 점유 시 이번 작업의 검증용 주소는 http://127.0.0.1:5183 이다.

```powershell
Set-Location -LiteralPath 'D:\DEV\map-apps'
pnpm.cmd --filter @map-apps/park-info-pwa exec vite --host 127.0.0.1 --port 5183 --strictPort
```

빌드 결과는 앱의 dist이며, PWA 설치·서비스 워커·배포와 토스/Android 검증은 별도다. 환경변수와 인증키는 PWA에서만 처리하며 로그에 출력하지 않는다.

### 동네콕 위치 검사 (2026-12-09)

추가 의존성 없이 Node 24 내장 테스트와 TypeScript 로딩을 사용한다.

```powershell
Set-Location -LiteralPath 'D:\DEV\map-apps'
pnpm.cmd test:park-info:pwa
pnpm.cmd --filter @map-apps/park-map test
```

실제 GPS는 HTTPS 또는 localhost에서 현재 위치 버튼을 누르고 권한 허용 후 별도 확인한다. 거부 후에는 브라우저/앱 설정에서 허용하고 다시 시도한다. 단위 검사와 모의 GPS 브라우저 검사는 실제 수신·실기기 정확도 검증을 대신하지 않는다.

### 동네콕 출처·안내 정책 검사 (2026-12-09)

데이터 정책 6개, 상세 표시 정책 3개, 지도 3개, PWA 위치 어댑터 13개를 함께 검사한다.

```powershell
Set-Location -LiteralPath 'D:\DEV\map-apps'
pnpm.cmd --filter '@map-apps/park-*' -r --if-present test
pnpm.cmd --filter '@map-apps/park-*' -r typecheck
pnpm.cmd --filter @map-apps/park-info-pwa build
```

### 실제 시설·지도 연결 검사 (2026-12-09)

실행 위치는 아래와 같다. 공통 core3/data10/map5/ui2와 PWA GPS13으로 총33개 단위 검사를 실행한다.

```powershell
Set-Location -LiteralPath 'D:\DEV\map-apps'
pnpm.cmd --filter '@map-apps/park-*' -r --if-present test
pnpm.cmd --filter '@map-apps/park-*' -r typecheck
pnpm.cmd --filter @map-apps/park-info-pwa build
```

개발 서버에서 공통 안내를 확인한 뒤 현재 위치 버튼으로 검색을 시작한다. 실제 기기 GPS는 HTTPS 또는localhost에서 별도 확인한다. 이번 Edge 검사는 모의GPS와 실제Supabase/타일을 사용했다. 실제 데이터를 사용하는 검사는 테스트 스크립트에 상시 포함하지 않는다.
