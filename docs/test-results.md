# 검증 기록

## 2026-12-17 — 부분 구현 체크

| 실행 명령 | 실제 결과 |
|---|---|
| `node -v` | v24.21.0 |
| `npm -v` | 11.19.0 |
| `npm install -w backend --save-exact express@5.3.0 express-session@1.19.0 better-sqlite3@13.2.0 argon2@0.45.3 helmet@9.0.0` | 설치 성공 |
| `npm install -w backend --save-dev --save-exact supertest@7.3.2` | 설치 성공 |
| `npm install -w frontend --save-exact vue@3.5.47` | 설치 성공 |
| `npm install -w frontend --save-dev --save-exact vite@8.4.4 @vitejs/plugin-vue@6.1.1` | 설치 성공; 당시 audit 0 vulnerabilities |
| `node --check backend/src/services/domain.js` | 문법 검사 성공 |
| `node --check backend/src/middleware/session-store.js` | 문법 검사 성공 |
| 아래 메모리 DB 초기화 확인 | schema version 1, foreign keys 1 |
| `docker --version` | 실패: WSL UtilBindVsockAnyPort socket failed 1 |

DB 확인 명령:

```sh
node --input-type=module -e 'import {openDatabase} from "./backend/src/db/index.js"; const db=openDatabase(); console.log("schema version",db.pragma("user_version",{simple:true})); console.log("foreign keys",db.pragma("foreign_keys",{simple:true})); db.close();'
```

npm 최초 조회는 샌드박스 DNS EAI_AGAIN으로 실패했고, 승인된 외부 실행으로 조회 및 설치했다. npm이 argon2/better-sqlite3 설치 스크립트 승인 경고를 출력했다. better-sqlite3 메모리 DB 실행은 성공했으며 Argon2 실행 검증은 아직 남아 있다.

**미실행:** API/업무 규칙 자동화 테스트, 정상·예외·권한·중복·경쟁 조건, 브라우저 검증, 프론트 빌드, Docker 빌드/볼륨 영속성, HTTPS/JCloud. 문법 검사 및 DB 생성 성공은 이들 검증의 통과를 의미하지 않는다.

## README 작성 시 재확인

- `node --check backend/src/services/domain.js`: 종료 코드 0.
- `node --check backend/src/middleware/session-store.js`: 종료 코드 0.
- README의 메모리 DB 확인 명령: 종료 코드 0, `schema version 1`, `foreign keys 1`.
- 로컬 상대 링크 존재 검사와 `git diff --check`: 통과.
- npm ci, 파일 DB 생성 예제, 웹 실행·빌드·자동화 테스트는 이번 문서 작업에서 실행하지 않음.

## F-01 세션 스토어

- `node --test --test-isolation=none --test-reporter=spec backend/tests/session-store.test.js`: **6개 통과**.
- 준비/동작/기대: 시계 0에서 세션 생성 후 정확히 7일 조회 → 만료; 6/12/13일 활동 후 정확히 14일 조회 → 만료; destroy 후 지연 set/touch → 부활 없음; 만료 후 지연 저장 → 거절; loginAt를 바꾼 재저장 → 기존 절대 만료 유지; 파일 DB 닫기/열기 → 인증 데이터 유지. 모두 실제 결과 일치.
- 이 환경의 기본 격리 실행 `node --test ...`는 파일 단위 1개만 보고하므로 이를 6개 업무 규칙 통과 근거로 사용하지 않았다. 직접 실행 및 `--test-isolation=none`에서 6개 세부 사례 실행을 확인했다.
- Argon2id 임시 문자열 hash/verify 실행: true. 원문·해시 출력 없음.

## F-01 계정 서비스

- `node --test --test-isolation=none backend/tests/auth-service.test.js`: **7개 통과**.
- 해시 저장/공개 응답, 대소문자 중복/로그인, 이모지 비밀번호 14·15·128·129 경계, 공백 보존/확인 불일치, ID 경계/타입/추가 필드, 계정 없음과 오인증 동일 오류, 동시 가입 한 건 저장을 확인했다.

## 설정 검증

- `node --test --test-isolation=none backend/tests/config.test.js`: **4개 통과**. 개발 기본값, 시크릿/포트/모드 오류, 운영 HTTPS·프록시 설정, 개발 HTTP 외부 바인딩·출처 거절 확인.

## F-01 인증 HTTP 계약

- 샌드박스 `node --test --test-isolation=none backend/tests/auth-http.test.js`: loopback listen EPERM으로 8개 실행 실패. 앱 로직 실패로 분류하지 않으며 권한 승인 후 재실행했다.
- 승인된 환경에서 같은 명령으로 기본 8개 통과 후, 저장 실패/토큰 재발급 추가를 포함해 **10개 통과**.
- 4 API 응답, 미인증, 세션 식별자 회전·로그아웃 후 쿠키 재사용 거절, CSRF 출처/토큰/타 브라우저, 11회 오인증 후 정상 로그인(잠금 없음), 7일/14일 만료, 잘못된 JSON/추가 필드/본문 크기, DB 실패 시 내부 정보 비노출과 계정 미생성, 인증 저장 실패 시 로그인 불성립, 이전 CSRF 토큰 거절을 확인했다.

## F-01 보안 및 앱 재생성

- `node --test --test-isolation=none backend/tests/auth-security.test.js` (loopback 승인 실행): **5개 통과**.
- 첫 실행은 4개 통과/1개 실패: 쿠키 TTL을 변경되지 않는 스토어 직렬화 값으로 검사한 테스트 오류였다. express-session touch는 last_seen만 갱신하므로 실제 Set-Cookie Expires와 DB 절대 만료 잔여량을 검사하도록 수정한 뒤 5개 통과.
- 운영 HTTP 거절, Secure Host 쿠키, 비신뢰 프록시 헤더 거절, CSP/no-store/헤더, 로그인 13일 후 쿠키 TTL 1일 제한, 파일 DB/앱 재생성 후 로그인 유지 확인. 외부 HTTPS는 미실행.

## 로컬 실행 기반

- `DB_PATH=/tmp/pomodoro-init-check.sqlite npm run db:init` 두 차례: 모두 종료 0, 스키마 버전 1.
- `node --check backend/src/server.js`: 통과.
- `npm test` (loopback 승인 실행): 해당 시점 **32개 통과**.
- `node --test --test-isolation=none backend/tests/server.test.js` (승인 실행): **2개 통과**. 별도 프로세스의 기동/인증 bootstrap HTTP 응답/정상 종료, 시크릿 없는 기동 실패 확인.

## 집중된 P0 API 검증

- `node --test --test-isolation=none backend/tests/study.test.js` (loopback 승인): **5개 통과**.
- 목표/완료/메모/재로그인/보관/재활성화 정상 흐름, 25분·55분 ±1ms와 GET 도메인 무변경, 타인 조회/변경 거절, 메모 200/201 코드 포인트·최신성·삭제·KST·저장 실패 독립성, 동시 시작/완료/보관 및 만료 정리+시작 실패 롤백 확인.
- 다중 OS 프로세스의 SQLite 경쟁 부하 및 실제 네트워크 응답 유실 시뮬레이션은 별도 미실행.

## Vue 빌드 및 실제 Chromium 핵심 흐름

- `npm run build`: 통과. 이후 CSP 수정 후 `npm run build -w frontend -- --logLevel error`: 통과.
- 최초 브라우저 검증 요청은 자동 승인 검토의 사용량 한도로 실행되지 않았다. 이후 승인 경로 재시도 시 임시 Playwright 경로 소실로 실패하여 Playwright 1.66.0을 개발 의존성으로 고정 설치했다.
- 첫 실제 브라우저 실행은 핵심 흐름을 수행했으나 인라인 폰트의 CSP 거절을 마지막 콘솔 검사에서 발견해 실패했다. Vite 인라인 자산 생성을 끈 뒤 재실행했다.
- `CHROMIUM_PATH=/home/wogus3543/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser`: **통과**. 1440×1000 및 390×844 Chromium에서 가입/로그인, 목표 3개 생성, 시작/새로고침 복원, 명시적 완료/메모, 재로그인 복귀, 취소, 모바일 기록 확인. JS/콘솔 오류와 가로 넘침 없음.
- 완료 시각은 scripts/browser-smoke.mjs의 테스트 앱에 주입한 시계를 25분 이동시켰다. 제품 API에는 시간 조작 기능이 없다.
- `artifacts/dashboard-desktop.png`, `artifacts/dashboard-mobile.png`를 생성하고 시각적으로 확인했다. artifacts는 Git 제외. 실제 모바일 기기/Safari/Firefox는 미실행.
- `npm test`: 현재까지 전체 39개 통과. 이후 로컬 Docker 설정 사례를 추가하여 `node --test --test-isolation=none backend/tests/config.test.js` 5개(기존 4+추가 1) 통과.
- `npm run setup`, `npm run db:init`: 로컬 환경 파일 생성(시크릿 미출력), DB 스키마 버전 1 확인. 실제 .env와 data는 Git 제외.

## 시연 데이터 CLI 확인

- `node --check backend/src/db/seed.js`: 통과.
- `node --input-type=module` heredoc에서 임시 DB/임의 생성 비밀번호를 준비하고 `spawnSync(process.execPath, ['backend/src/db/seed.js'], {env: ...})` 실행: 종료 0. DB를 다시 열어 계정 1·목표 4·COMPLETED 12·IN_PROGRESS 1을 확인, 임시 데이터 삭제. 출력: `Seed PASS: 1 account, 4 goals, 12 completed, 1 ready session.`

## Docker 확인

- 승인된 환경 `docker version`: 클라이언트 29.9.3 확인, 서버 실패. `dockerDesktopLinuxEngine` named pipe 없음/데몬 연결 불가.
- `docker compose -f compose.yaml -f compose.local.yaml config --quiet`: **종료 0**, 로컬 override 병합/Compose 구문 확인. 비밀값 출력하지 않음.
- `node --test --test-isolation=none backend/tests/config.test.js`: **5개 통과**, 개발 컨테이너 바인딩 예외와 운영에서 해당 예외 거절 포함.
- **미실행:** Docker build/up, 컨테이너 재생성/볼륨 영속성, 외부 HTTPS, JCloud. Compose 구문 성공을 배포 성공으로 간주하지 않는다.

## 최종 로컬 검증 요약

| 실제 명령 | 결과 |
| --- | --- |
| `npm test` | **40개 통과, 실패/스킵 0** (node:test + Supertest, 2026-12-17 작업 세션) |
| `npm run build -w frontend -- --logLevel error` | 종료 0, 최종 CSS/라이선스 포함 빌드 |
| `CHROMIUM_PATH=/home/wogus3543/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | 핵심 UI 흐름 통과, 데스크톱/모바일 가로 넘침·JS/콘솔 오류 없음 |
| `docker compose -f compose.yaml -f compose.local.yaml config --quiet` | 종료 0 |
| `git diff --check` | 통과 |
| README/수동 확인 문서 상대 링크 존재 검사 | 통과 |
| `git check-ignore .env data/pomodoro.sqlite artifacts/dashboard-desktop.png frontend/dist/index.html` | 네 경로 모두 제외 확인 |

미실행 항목: 깨끗한 별도 머신 npm ci, Docker 이미지 빌드·컨테이너 실행/재생성/볼륨, 실제 외부 TLS·JCloud, Safari/Firefox·실제 모바일 기기, 다중 OS 프로세스 부하, 실제 25분 대기 사용자 확인. 테스트 시계 기반 완료 확인은 실제 시간 대기를 대체한 자동 검증이다.

## 로컬 시연 계정 확인

- `node --env-file-if-exists=.env --input-type=module` heredoc 실행으로 계정 목록을 조회: 생성 전 빈 배열.
- 같은 실행 방식에서 계정별 임의 비밀번호를 생성하고 기존 `backend/src/db/seed.js`를 spawnSync로 실행: 4회 모두 종료 0.
- createAuthService.login으로 demo01~demo04 각각 인증 성공 및 DB의 사용자별 COMPLETED 수 12 확인. 진행 세션 생성 옵션은 0. 비밀번호를 문서에 기록하지 않았다.

## 비밀번호 8자 정책 및 계정 교체 확인

- `node --test --test-isolation=none backend/tests/auth-service.test.js`: 7개 통과. Unicode 코드 포인트 경계를 7/8/128/129로 변경하여 확인.
- `npm run build -w frontend -- --logLevel error`: 종료 0.
- `node --env-file-if-exists=.env --input-type=module` heredoc: 기존 시연 계정 삭제 및 4개 신규 계정 생성 후 createAuthService.login으로 모두 인증 성공 확인. 각 목표 4개/완료 12개, 기존 계정 부재, PRAGMA foreign_key_check 빈 배열 확인. 비밀번호/DB는 Git 미포함.

## QA-01 검증 (2026-12-18)

- `npm test` 실행에서 무이력 목표 생성→보관→DELETE 409/STATE_CONFLICT→목표 보존→재활성화→실제 삭제와, 이력 있는 보관 목표 반복 DELETE 거절을 확인했다. 전체 결과는 QA-02 검증 항목에 기록한다.

## QA-02 회귀 검증 (2026-12-18)

- `npm test`: **43개 통과, 실패/스킵 0**. QA-01 무이력 보관 삭제 거절과 QA-02 25개 미인증 세션 생성/쿠키 재사용/7일 후 일괄 정리/이후 정상 로그인 포함.
- `node --test --test-isolation=none backend/tests/session-store.test.js`: **7개 통과**. 유휴/절대 만료 sweep, 유효 세션 보존, 폐기 표식 만료, 늦은 저장/활동의 세션 부활 거절.
- `node --test --test-isolation=none backend/tests/server.test.js`: **2개 통과**. 별도 프로세스 시작 전에 준비한 만료 행이 기동 후 제거됨을 확인. 실제 1시간 대기는 하지 않았으며 주기 타이머는 코드로 연결하고 동일 prune 메서드를 주입 시계로 검증했다.

## Docker 재검증 결과 (2026-12-18)

| 실행 명령 | 실제 결과 |
| --- | --- |
| `docker version` | 종료 0, 클라이언트/서버 29.9.3, linux/amd64 |
| `docker compose -p pomodoro-qa build app` | 종료 0, pomodoro-qa-app 빌드 성공. npm ci 및 native 모듈 실행·Vue 빌드 성공 |
| `node scripts/docker-smoke.mjs` | 종료 0. Vue 정적 응답·가입/로그인·목표 생성·컨테이너 재생성 후 인증/목표 영속성·QA-01 DELETE 409 확인 |
| `git diff --check` | 통과 |

테스트 컨테이너는 localhost 임시 포트와 별도 무작위 이름 볼륨 사용. 종료 시 생성한 테스트 컨테이너/볼륨만 정리했다. Docker local HTTP 검증이며 운영 HTTPS 프록시/인증서/JCloud/Compose 전체 운영 기동을 확인한 것은 아니다. 과거 Docker 데몬 연결 실패 기록은 당시 결과로 보존하고 본 항목으로 최신 상태를 정정한다.

## 메뉴 라우팅 검증 (2026-12-18)

- `npm run build -w frontend -- --logLevel error`: 종료 0.
- `CHROMIUM_PATH=/home/wogus3543/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser`: 종료 0.
- 기존 가입→목표→집중 복원/완료→메모→재로그인/모바일 기록 검증에 추가: 대시보드→목표→기록 후 뒤로가기 2회/앞으로가기, /goals 새로고침, 보관 탭 쿼리 새로고침, /history?goalId=3 직접 접속/필터 복원, 로그아웃 후 /focus 직접 접속 및 로그인 경로 유지, 집중 시작 후 메뉴 이동/뒤로가기/새로고침에서 진행 세션 유지. JS/콘솔 오류·가로 넘침 없음.
- 검증은 빌드 결과를 Express가 제공하는 Chromium 환경, 격리 메모리 DB/주입 시계를 사용했다. 제품 로컬 계정/DB는 변경하지 않았다. 이번 UI 수정에 백엔드 전체 테스트는 재실행하지 않았다.

## JCloud 배포 준비 점검 (2026-12-18)

- `ssh -o BatchMode=yes -o ConnectTimeout=12 jcloud-pomodoro ...`: 누락된 .pe 키 경로로 인증 실패.
- `ssh -o BatchMode=yes -o ConnectTimeout=12 -o IdentitiesOnly=yes -i /home/wogus3543/.ssh/LeeJaeHyeon.pem jcloud-pomodoro ...`: 읽기 전용 OS/CPU/IP/메모리/디스크/포트/명령 존재 점검 성공. docker ps는 직접 접근 권한 거절 후 sudo -n docker ps -a로 재확인: 컨테이너 없음. sudo -n docker info 성공, sudo -n ufw status는 inactive.
- `docker compose -f compose.yaml -f deploy/compose.jcloud-check.yaml config --quiet`: 로컬 구문 검사 종료0. 서버에서 Compose up/build는 실행하지 않았다.
- 개인 키 본문, .env, 쿠키 원문은 조회/출력하지 않았다. 웹 기능/DB 코드 변경이 없어 npm test는 재실행하지 않았다. 외부 HTTP/HTTPS 응답 검증은 배포 승인 이후 수행한다.

## UX-1 복귀 화면 기본 목표 검증 (2026-12-18)

- `npm run build -w frontend -- --logLevel error`: 종료 0.
- `CHROMIUM_PATH=… npm run test:browser`: 종료 0. scripts/browser-smoke.mjs에 회귀 단계 추가 — 완료·메모가 있는 목표 이후 이력 없는 새 목표를 추가(새 목표 선택 시 목표별 빈 상태 문구 확인) → 로그아웃/재로그인 → 클릭 없이 맥락 패널에 마지막으로 공부한 목표와 메모가 표시되고 새로고침 후에도 유지됨을 확인. 수정 전 동작(최근 생성 목표 선택)에서는 이 단계가 실패한다.
- 격리 메모리 DB·주입 시계 사용. 백엔드 미변경으로 npm test는 재실행하지 않았다.

## UX-2 25분 경과 알림 검증 (2026-12-18)

- `npm run build -w frontend -- --logLevel error`: 종료 0.
- `CHROMIUM_PATH=… npm run test:browser`: 종료 0. 진행 중 탭 제목 `MM:SS 집중 중 · 이음`, 25분 후 `완료를 눌러 주세요 (…까지) · 이음`과 "…까지 완료를 눌러야 기록돼요" 안내 확인을 추가했다.
- 별도 Playwright 점검(주입 서버 시계 + page.clock으로 두 시계를 함께 25분 진행, 알림 권한 허용, 탭 숨김 모사): 진행 안내 "오전 10:25부터 완료할 수 있어요", 전환 시 비프 오실레이터 2회·Notification 1회("알림 테스트 · 오전 10:55까지 완료를 눌러야 기록돼요."), 완료 대기 상태에서 새로고침 시 추가 알림 0회, 완료 후 원래 탭 제목 복귀 — 통과. 실제 스피커 출력·OS 알림 표시는 자동 검증 범위 밖이다.
- 백엔드 미변경으로 npm test는 재실행하지 않았다.

## UX-3 학습 기록 상태 설명 검증 (2026-12-18)

- `npm run build -w frontend -- --logLevel error`: 종료 0.
- `CHROMIUM_PATH=… npm run test:browser`: 종료 0. 취소한 세션 카드에 취소 설명 문구가 표시됨을 확인하는 단계를 추가했다.
- 별도 Playwright 점검(주입 시계로 시작 후 56분 경과): 학습 기록 첫 카드가 `만료` 배지, "2026년 12월 10일 오전 10:00 시작", 만료 설명 문구를 표시함을 확인 — 통과.
- 백엔드 미변경으로 npm test는 재실행하지 않았다.

## UX-4 재방문 만료 안내 검증 (2026-12-18)

- `npm run build -w frontend -- --logLevel error`: 종료 0.
- `CHROMIUM_PATH=… npm run test:browser`: 종료 0. 진행 중 세션에서 서버 시계를 56분 진행 후 새로고침 시 만료 안내 표시, 다시 새로고침 시 미표시 단계를 추가했다.
- 별도 Playwright 점검: 집중 시작 후 탭을 닫고 2시간 뒤 새 탭에서 열면 "2026년 12월 10일 오전 10:00에 시작한 집중(알림 테스트)은 55분 안에 완료하지 않아 만료됐어요…" 표시, 새로고침 시 반복 없음, 다른 브라우저 컨텍스트에서 로그인 시 1회 표시, 최근 세션이 CANCELLED이면 안내 없음 — 통과.
- 백엔드 미변경으로 npm test는 재실행하지 않았다.

## UX-5 가입·로그인 안내 검증 및 UX-1~5 최종 회귀 (2026-12-18)

- `npm run build -w frontend -- --logLevel error`: 종료 0.
- `CHROMIUM_PATH=… npm run test:browser`: 종료 0. 가입 직후 별도 로그인 없이 대시보드와 첫 목표 안내 표시, 하단 "최신 상태 확인" 버튼 부재, 직접 로그아웃 후 접속 시 만료 안내 미표시, 서버 시계 8일 진행 후 새로고침 시 로그인 만료 안내 표시를 추가 확인했다.
- 별도 Playwright 점검(UX-2 알림, UX-3 만료 카드, UX-4 재방문 만료 안내)을 새 가입 흐름에 맞춰 최종 코드에서 재실행: 모두 통과.
- `npm test`: **43개 통과, 실패/스킵 0** (백엔드 미변경 확인용 회귀).
- 미검증: 가입 성공 후 자동 로그인 요청만 실패하는 경우의 대체 안내(네트워크 장애 모사 필요)는 자동 테스트하지 않았다.

## 명시적 HTTP 배포 모드 검증 (2026-12-18, 로컬)

- `npm test`: **47개 통과, 실패 0**. 기존 43개에 4개를 추가했다.
  - config: HTTP 배포 허용·거절 조건.
  - http-deployment 3개:
    - 비Secure 포트 이름 쿠키, HSTS·upgrade·COOP 없음, 위조된 `X-Forwarded-Proto` 무시.
    - 다른 Origin과 토큰 누락 403, 로그인 세션 재발급, 로그아웃 후 이전 쿠키 401.
    - 같은 전송에서 기본 production은 계속 400 `HTTPS_REQUIRED`이고 COOP를 유지.
- `docker compose -p pomodoro-httpcheck --env-file <임시> -f compose.yaml -f deploy/compose.http.yaml up -d --build`: 종료 0. 공개 주소는 127.0.0.1:3917(사용자 개발 서버의 3000번 포트를 피함)이고 시크릿은 임시 무작위 값이다.
- `node scripts/http-smoke.mjs http://127.0.0.1:3917 <상태>`: PASS (§ 항목 전부).
- `up -d --force-recreate` 후 `--after-recreate`: PASS. 같은 쿠키로 인증되고 목표와 취소 이력이 유지되었다.
- 비보안 컨텍스트 Chromium 점검(`APP_ORIGINS=http://pomodoro.test:3917`, host-resolver로 127.0.0.1에 연결, `isSecureContext=false`):
  - 처음 실행에서는 helmet COOP 헤더 때문에 콘솔 오류가 발생해 실패했다.
  - HTTP 배포 모드에서 COOP를 끈 뒤 다시 빌드해 재실행했고, 다음 흐름이 모두 PASS였다: 가입 후 자동 로그인(/history 딥링크 유지), 목표 생성, 집중 시작, 탭 제목 `25:00 집중 중 · 이음`과 완료 가능 시각 안내, 새로고침 복원, 취소와 기록의 취소 사유, `/goals?status=ARCHIVED`·`/focus` 직접 접속, 쿠키 `pomodoro-3917.sid`(httpOnly, Secure 아님, Lax), 로그아웃 후 재로그인. JS·콘솔 오류는 없었다.
- `npm run test:browser`: PASS (UX-1~5 회귀 유지).
- 정리: 이 점검에서 만든 compose 프로젝트, 네트워크, 볼륨 `pomodoro-httpcheck_app-data`, 이미지 `pomodoro-httpcheck-app`만 삭제했다.
- 미검증: 실제 JCloud 외부 접속, 실제 25분 대기 후 완료, HTTP에서 소리와 Notification이 실제로 출력되는지.

## 사용자 설명서 확인 (2026-12-18)

- docs/user-guide.md를 현재 프론트엔드 소스와 대조하여 회원가입·타이머·메모·기록·목표 관리 문구를 확인했다.
- Python 문서 점검: Markdown 코드 펜스 짝, 주요 안내(8~128자/55분/메모 생략/HTTP 주소·제한/뒤로가기) 포함 확인, PASS.
- `git diff --check`: 통과. 문서만 추가하여 앱 빌드/자동화/외부 접속 검증은 재실행하지 않았다.

## P1 백엔드 핵심 검증 (2026-12-18)

- `node --test --test-isolation=none backend/tests/p1.test.js`: 4개 통과. v1→v2 기존 계정/인증 데이터 보존, 10개 페이지/정렬/실효 만료 필터/소유권, KST 날짜 경계/월요일 주간/빈 날짜/보관 완료 집계, 첫 완료·2일 제외 및 3일 복귀·중복 완료 방지·CSRF/확인 상태 저장.

## P1 화면 확인 중간 결과

- `npm run build -w frontend -- --logLevel error`: 통과.
- `npm test`: 전체 **51개 통과**, 기존 HTTP 배포 테스트 포함.
- `CHROMIUM_PATH=/home/wogus3543/.cache/ms-playwright/chromium-1148/chrome-linux/chrome node scripts/p1-browser-smoke.mjs`: 최종 통과. 최초 시도는 로그인 후 목표 로딩 대기 부족으로, 두 번째는 상태 select의 접근성 이름 매칭으로 실패했다. 로딩 대기와 명확한 aria-label을 적용 후 통과.
- Chromium에서 최신4개/전체7개 더보기, 목록 밖 최근 학습 목표 유지, 25개 기록의 10/10/5페이지, 상태/정렬/재접속, 월별 통계 모바일 가로 넘침 없음, 3일 복귀 후 확인/새로고침 중복 없음 확인. 제품 DB·서버 배포는 건드리지 않았다.

## P0 UX 회귀 확인 (P1 변경 후)

- `CHROMIUM_PATH=/home/wogus3543/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser`: 통과. Claude UX1~5 및 메뉴 뒤로가기·깊은 경로·집중 복원 단계를 유지했다. 기록 화면 select가3개로 늘어 목표 선택자만 명시하도록 기존 스크립트를 최소 수정했다.
- 최신 파일은 서버 배포하지 않았고 기존 제품DB를 변경하지 않았다. v2 마이그레이션은 테스트용 v1 DB에서 계정/인증 행 보존을 확인했다.

## 사용자 설정·휴식·가변 시간 백엔드 검증

- `node --test --test-isolation=none backend/tests/timer-settings.test.js`: 3개 통과. 설정 범위·세션 시간 고정·완료 경계·통계 합산·휴식 재조회·중복 시작/이어가기·조기 이어가기 거절·종료·실효 만료 확인.
- `node --test --test-isolation=none backend/tests/timer-migration.test.js`: 기존 v2 계정/메모/복귀/인증/진행·만료 기록과 ID를 보존하며 v5/FK/진행 중 유일성을 검증. 첫 테스트에서는 세션 시간 직접 수정의 예외 기대가 실패하여, 시간 스냅샷 불변 트리거를 보강한 뒤 통과.
- `npm test`: 최종 55개 통과. 이전 실행은 위 불변 트리거 보강 전 54/55였고 수정 후 전체 재실행 통과.
- `npm run build -w frontend -- --logLevel error`: 종료0. 현재 새 화면 흐름 검증은 추가 진행 중.

## 사용자 설정·휴식 Chromium 최종 확인

- `CHROMIUM_PATH=/home/wogus3543/.cache/ms-playwright/chromium-1148/chrome-linux/chrome node scripts/timer-browser-smoke.mjs`: 종료0, PASS. 사용자 정보·프리셋15/25/40/50·직접1분·저장/재조회·진행 중 길이 고정·메모 저장/생략 후 휴식·새로고침 복원·휴식 후15분 이어가기·종료·집중 시간 합계 확인. 390px 모바일 가로 넘침 없고 JS 오류 없음.
- 같은 CHROMIUM_PATH의 `npm run test:browser`: 종료0, PASS. 기존 UX1~5·뒤로가기·복원 유지. 메모 후 새로 추가된 휴식 종료 단계와 가변 만료 안내문만 반영.
- 같은 CHROMIUM_PATH의 `node scripts/p1-browser-smoke.mjs`: 종료0, PASS. 최신4개·페이지/상태/정렬·모바일 통계·3일 복귀 안내 유지.
- 위 두 기존 회귀 스크립트의 제한된 샌드박스 실행은 HTTP listen EPERM으로 실패했다. 로컬 임시 서버 실행 권한을 적용한 재실행에서 모두 통과했다.
- 실제 스피커·OS 알림, Safari/Firefox/실기기, 최신 이미지 Docker 빌드·JCloud 배포는 미실행. 운영 DB·배포 환경을 변경하지 않았다.

- 문서 점검: README에 사용자 설정·휴식·가변 집계·DB v5·새 API·검증 명령을 반영. 브라우저 회귀 검증과 결과는 b977eb2에 별도로 기록. Markdown 코드 펜스/내용 검사 및 git diff --check 통과. 앱은 직전55개/Chromium 회귀 결과를 유지하며 문서만 변경.

- 문서 점검: 사용자 설명서와 수동 절차에 프리셋/직접 입력·설정 저장·완료 유예·휴식 복원·이어가기/종료를 안내. Markdown 코드 펜스/내용 검사 및 git diff --check 통과. 앱은 직전55개/Chromium 회귀 결과를 유지하며 문서만 변경.

- 문서 점검: Claude 인계에 추가 API·변경 파일·설계 변경 이유·DB 백업/자동 업그레이드·롤백 제약·실제 검증/미검증 범위를 정리. 배포 미실행. Markdown 코드 펜스/내용 검사 및 git diff --check 통과. 앱은 직전55개/Chromium 회귀 결과를 유지하며 문서만 변경.

## 최종 상태 — 사용자 설정·휴식

- 자동화: `npm test` 55/55 통과. `npm run build -w frontend -- --logLevel error` 종료0.
- Chromium: `CHROMIUM_PATH=/home/wogus3543/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`를 지정한 `npm run test:browser`, `node scripts/p1-browser-smoke.mjs`, `node scripts/timer-browser-smoke.mjs` 모두 종료0. 실제 스피커/OS 알림 출력 검증을 뜻하지 않는다.
- 문서4개 Markdown 검사와 `git diff --check` 통과. AGENTS.md에 사용자 승인된 가변 시간/휴식 규칙과 Claude 배포 책임을 반영했다.
- 미실행: 이번 변경 이미지 Docker 빌드·볼륨 재생성·실제 JCloud/HTTPS·Safari/Firefox·실제 모바일 기기·운영 데이터 마이그레이션. 과거 Docker 성공 기록과 이번 변경 검증을 구분한다.

## 사이트 사용 가이드 검증 (2026-12-18)

- `npm run build -w frontend -- --logLevel error`: 종료0.
- `CHROMIUM_PATH=/home/wogus3543/.cache/ms-playwright/chromium-1148/chrome-linux/chrome node scripts/timer-browser-smoke.mjs`: 종료0/PASS. 주 메뉴→/guide,7단계, FAQ 열기, 새로고침 유지, 대시보드 링크, 뒤로가기·앞으로가기,1440/1024/820/768/390px 페이지 가로 넘침 없음. 기존 개인설정·완료→메모→휴식→복원→이어가기/종료도 통과. 임시 DB만 사용.
- `git diff --check`: 통과. 정적 프론트 안내 추가로 백엔드 테스트는 재실행하지 않았다. 실제 모바일 기기/타 브라우저·운영 배포는 미실행.

## README 최신화 확인 (2026-12-18)

- Python3 문서 점검: README 코드 펜스 짝·모든 로컬 Markdown 링크 대상 존재·1분 시연/32개 API/55개 테스트/v5/사용 가이드/계정 미생성 안내 포함 확인, PASS.
- `git diff --check`: 통과. package.json, seed.js, Compose, 기존 검증 기록과 설명을 대조했다.
- 문서만 갱신하여 앱 테스트·Docker 빌드·서버 접속·계정 생성·외부 배포는 실행하지 않았다.
