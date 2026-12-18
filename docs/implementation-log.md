# 구현 기록

## 2026-12-17 — 초기 구현 및 기능별 커밋 시작

- 공식 PDF를 pdftotext로 추출하여 확인했고, 기획 통합본·기능명세서·API 명세서·최신 시스템 설계 통합본을 읽었다.
- 원본 자료는 pomodoro_codex_구현_인계자료/에 있었으며 docs/reference/에 복사했다. 기존 앱 소스는 재사용하지 않았다.
- 로그인 실패 제한은 최신 사용자 결정대로 구현하지 않는다.
- Node 24.21.0 환경에서 npm workspaces와 명시 버전 의존성/lockfile을 생성했다.
- 작성된 코드: SQLite 스키마/초기화 모듈, SQLite 인증 세션 스토어, 입력/오류 유틸리티, 목표·집중 세션·메모·요약 업무 서비스.
- **부분 구현:** HTTP 라우트, 인증 API, Vue 화면, 자동화 테스트, Docker 구성은 아직 작성되지 않았다. package.json의 실행 명령 일부는 후속 파일 작성 전까지 실행할 수 없다.
- 최신 완료 정렬은 ended_at DESC, id DESC로 선택했다. 만료 완료 요청의 EXPIRED 저장은 트랜잭션 커밋 후 업무 오류를 반환한다.
- 추가 검토 필요: 보관 목표 DELETE의 응답과 무이력 보관 목표 삭제 정책에 대해 최신 사용자 규칙과 현재 서비스의 ACTIVE 검사 정합성을 후속 구현에서 확인한다.
- Figma 연결 도구에서 Make 리소스 목록 조회는 성공했으나 본문 읽기는 실패했다. 사용자 제공 docs/design/figma-make-reference의 App.tsx와 CSS를 읽어 디자인을 분석했다.
- 기본 이음 오리지널 시안: 세이지 그린, 둥근 카드, 데스크톱 3열/모바일 타이머 우선. Vue 컴포넌트와 CSS 토큰으로 옮길 예정.
- 시안의 모의 인증·localStorage 데이터·시간 건너뛰기·테마 선택은 사용하지 않는다. ID/비밀번호/제목/메모 검증과 중복 제목 정책은 승인 명세를 따른다.
- AI 활용: Codex가 문서 검토, 신규 코드 및 구성 작성, 디자인 분석을 수행했다. 아래 테스트 기록은 실제 실행 범위만 기재한다. 사용자 브라우저 검토는 아직 수행되지 않았다.
- 사용자 지시에 따라 기존 작성물을 구성/DB/세션 스토어/업무 서비스 단위로 커밋하고, 이후 기능 구현과 관련 검증 후 커밋한다. 원격 push는 수행하지 않는다.
- 작업 폴더의 .git이 비어 있어 git init으로 신규 저장소를 초기화했다. 기존 커밋은 확인되지 않았다.

## README 작성

- 프로젝트 소개, P0 규칙, 기술/폴더 구성, 로컬 설치 및 DB 확인, 향후 웹 실행 명령, 환경변수·Docker·제출 준비 상태를 README.md에 작성했다.
- 미구현 서버/Vue 진입점으로 현재 웹서비스가 실행되지 않는 점과 npm ci·브라우저·배포 미검증 상태를 명시했다.
- 문서의 문법 검사 및 메모리 DB 확인 명령을 재실행했다. 이번 작업은 문서 변경이며 앱 기능 변경은 없다.

## F-01 — 인증 세션 저장소 검증

- 인증 API 연결에 앞서 기존 스토어를 검토했다. loginAt=0의 절대 만료 계산과 만료 이후 늦게 도착한 set/touch가 유휴 만료를 되돌릴 수 있는 문제를 수정했다.
- 로그아웃 후 지연 저장에 대한 폐기 표식, 정확한 7일/14일 경계, 파일 DB 재연결 영속성을 검증했다. 메모리 스토어를 사용하지 않는다.
- 전체 약 60개 의미 있는 커밋 목표를 작업 규칙에 반영했다.

## F-01 — 계정 서비스

- Argon2id(m=19456 KiB, t=2, p=1), DB UNIQUE를 이용한 대소문자 무시 가입, 동일 실패 메시지의 로그인, 공개 사용자 필드 조회를 구현했다.
- 비밀번호 공백을 유지하며 Unicode 코드 포인트로 15~128자를 검사한다. 잘못된 Unicode surrogate 입력은 거절한다. 사용자명은 임의 트리밍하지 않는다.
- 존재하지 않는 계정에도 더미 해시 검증을 수행한다. 실패 횟수 제한·인위적 대기·잠금은 없다.

## 운영/개발 설정

- SESSION_SECRET 32바이트 이상 필수, 운영 APP_ORIGINS HTTPS 필수, 운영 쿠키 __Host 접두사, 명시적인 신뢰 프록시 IP/loopback 설정을 추가했다.
- 개발 HTTP는 loopback 바인딩과 localhost 출처로 제한한다. DB 경로는 실행 작업 폴더와 무관하게 저장소 루트 기준으로 해석한다.

## F-01 — Express 인증 API와 CSRF

- 승인된 인증 4개 API를 연결했다. 성공/오류 JSON 계약을 유지하며 가입은 자동 로그인하지 않는다.
- CSRF 전달은 별도 업무 API 추가 없이 GET /api/auth/me 응답의 X-CSRF-Token 헤더를 사용한다(미인증 401에서도 발급). 모든 인증 변경 요청은 세션 토큰과 허용 Origin을 함께 검사한다. CSRF 오류는 403 CSRF_INVALID이다.
- 로그인 시 세션 ID/토큰 재발급 및 저장 완료를 확인한다. 세션 저장 실패 시 해당 세션을 폐기하고 500을 반환한다. 로그아웃은 영속 데이터 무효화와 쿠키 삭제를 수행한다.
- Express 공통 JSON 오류, no-store, 서버 시각 헤더, Helmet/CSP, 운영 HTTP 거절, 빌드 존재 시 정적 서빙을 구성했다. Vue 미빌드 시 루트는 설명과 503을 반환한다.

## F-01 — 보안 설정 및 재시작 검증

- 운영 모드에서 Secure/HttpOnly/SameSite=Lax/__Host 쿠키와 HTTP 거절, 명시한 프록시 외 전달 헤더 거절을 확인했다.
- 파일 DB를 닫고 앱을 새로 생성한 뒤 동일 시크릿/쿠키로 인증이 유지되며 로그아웃 후 무효화됨을 HTTP 수준에서 확인했다.
- 프록시 HTTPS 테스트는 로컬 HTTP 요청의 신뢰된 전달 헤더를 이용한 구성 검증이다. 실제 TLS 인증서·외부 HTTPS·JCloud 배포 검증은 아니다.

## 로컬 서버 실행 기반

- backend/src/server.js, DB 초기화 CLI, .env.example을 추가했다. 시크릿 없이는 서버가 시작되지 않는다. DB는 자동 초기화되며 초기화 CLI 재실행은 기존 데이터를 삭제하지 않는다.
- npm test는 이 환경에서 세부 테스트 실행을 확인할 수 있도록 --test-isolation=none을 명시했다. 테스트별 독립 DB/시계를 사용한다.
- 실제 별도 Node 서버 프로세스 기동, /api/auth/me 401+CSRF 헤더, Vue 미빌드 루트 503, SIGTERM 정상 종료를 확인했다.

## F-02/F-04/F-05/F-06 API 연결

- 변경 파일: backend/src/routes/study.js, app.js, services/domain.js, services/errors.js, tests/study.test.js.
- 남은 17개 API를 기존 서비스에 연결하여 승인된 21개 API 전체를 구성했다. 인증·CSRF·소유권·엄격한 입력 검사를 적용했다.
- 보관 목표 DELETE도 세션 이력이 있으면 ARCHIVED 응답으로 보존하고, 무이력이면 실제 삭제하도록 최신 사용자 규칙에 맞춰 수정했다. archive 중복 전이는 409를 유지한다.
- 세션 목록 limit은 명세에 상한이 없으므로 기본 20/최대 1000으로 구체화했다. 최신 완료 정렬은 ended_at DESC,id DESC. 메모의 Unicode 줄바꿈과 잘못된 surrogate를 거절한다.
- 사용자 요청에 따라 확장 검증을 줄이고 핵심 통합 사례에 집중한다. docs/report/는 Claude 담당 영역으로 수정하지 않는다.

## Vue P0 화면 구현 완료

- 변경 파일: frontend/index.html, vite.config.js, src/App.vue, views/AuthView.vue·HistoryView.vue, components/*, services/api.js, styles.css, assets/* 및 패키지/lockfile.
- Figma 기본 시안의 로고·책상 일러스트·아이콘을 사용자 제공 소스에서 SVG/경로 자료로 추출했다. React 코드는 런타임에 통합하지 않았다. Noto Sans KR·Manrope는 로컬 폰트 패키지로 제공한다.
- 대시보드(목표/타이머/최근 학습/누적 성취), 목표 활성·보관 관리, 기록, 확대 집중, 로그인·가입, 목표/메모/취소 모달을 Vue로 구현했다. CSS 토큰과 공통 컴포넌트를 사용하고 모바일은 타이머 우선으로 배치한다.
- 실제 API 연동, CSRF 헤더, 서버 시각+performance.now 기반 표시, 새로고침·재접속 복원, 30초 주기/탭 복귀 동기화, 변경 응답 불확실 시 GET 재조회, 오류 표시를 적용했다. UI 시간 건너뛰기·모의 계정·테마 선택은 없다.
- 메모 생성/수정/빈 값 삭제, 과거/보관 기록 읽기 전용, 완료와 메모 저장 분리를 적용했다. 기록 목록은 최근 20개부터 100개씩 최대 1000개까지 더 조회한다.
- scripts/setup-env.mjs는 최초에만 로컬 .env를 0600 권한으로 생성하고 시크릿을 출력하지 않는다. 기존 파일은 보존한다.
- 브라우저 검증 중 발견한 Vite 작은 폰트 인라인/CSP 충돌을 assetsInlineLimit=0으로 수정했다. CSP를 약화하지 않았다.

## 시연 데이터 생성 CLI

- 변경 파일: backend/src/db/seed.js.
- DEMO_USERNAME/DEMO_PASSWORD를 환경변수로 받아 신규 계정·목표 4개·완료 이력 12개·선택 메모를 하나의 DB 트랜잭션으로 생성한다. 비밀번호는 Argon2id로 저장하며 출력하지 않는다. 기존 계정은 변경하지 않고 거절한다.
- DEMO_READY_SESSION=1을 명시하면 CLI에서 시작 시각이 25분 전인 진행 세션 하나를 추가한다. 짧은 시연을 위한 준비 데이터이며 제품의 집중 시간/완료 조건/API에는 변경이 없다.

## Docker 구성

- 변경 파일: Dockerfile, compose.yaml, compose.local.yaml, .dockerignore, .env.example, backend/src/config.js, backend/tests/config.test.js.
- Node 24.21.0 멀티스테이지 빌드: 전체 빌드 의존성, Vue 빌드, 백엔드 운영 의존성, 비루트 단일 Express 런타임. 고정 native 패키지의 사전 빌드 바이너리는 Docker 빌드 단계에서 실제 로딩하도록 구성했다.
- SQLite와 인증 데이터는 app-data 볼륨에 저장한다. 코드·이미지에는 .env/키/DB를 넣지 않는다. 기본 Compose는 운영 HTTPS 요구, 로컬 전용 override는 localhost HTTP 출처와 127.0.0.1 포트 공개를 사용한다.
- 컨테이너 내부 0.0.0.0 바인딩을 위한 DEV_CONTAINER_HTTP=1은 명시적 개발 전용 예외이며 production에서는 기동을 거절한다.
- Docker 데몬이 연결되지 않아 실제 이미지 빌드·재생성·볼륨 유지 확인은 미완료. JCloud에는 접속하지 않았다.

## 배포 자산 라이선스 및 최종 실행 안내

- 로컬 번들에 포함되는 Noto Sans KR/Manrope의 원본 OFL 라이선스를 frontend/public/licenses/에 포함했다. 빌드 결과와 Docker 정적 파일에도 복사된다.
- README.md를 현재 동작하는 setup/dev/build/start/db:init/db:seed/test/Docker 명령과 설정으로 갱신했다. 수동 브라우저 절차는 docs/manual-verification.md에 작성했다. 이는 테스트 수행 기록과 구분한다.
- 최종 소스 검증: 자동화 40개, Vue 빌드, 실제 Chromium 핵심 흐름 통과. Docker Compose 구문 통과; 실제 Docker 데몬 불가로 빌드/볼륨 테스트와 외부 HTTPS/JCloud는 미완료.
- .env, DB, 빌드 결과, 화면 캡처가 Git에서 제외됨을 확인했다. 사용자/Claude의 CLAUDE.md, docs/report/, 추가 보고서 구성안은 수정·스테이징하지 않았다.
- 약 60개 커밋은 목표치이며, 최근 구현 우선 요청에 맞춰 정상 흐름별 변경을 묶었다. 개수 채우기용 커밋/기존 이력 재작성은 하지 않았다.

## 로컬 시연 계정 4개 생성

- 사용자 요청으로 현재 .env의 DB_PATH가 가리키는 로컬 DB를 확인했고 기존 계정이 없었다.
- 기존 seed.js를 이용해 demo01~demo04를 생성했다. 각 계정은 목표 4개·과거 완료 12개·일부 메모를 가지며 진행 중 세션은 생성하지 않았다.
- 비밀번호는 계정별로 임의 생성하여 사용자에게 전달했고 소스/문서에는 저장하지 않았다. DB에는 Argon2id 해시만 저장한다. 로컬 DB는 Git 제외 상태를 유지한다.

## 최신 사용자 결정 — 비밀번호 최소 8자 및 로컬 계정 교체

- 사용자가 비밀번호 최소 길이를 15에서 8 Unicode 코드 포인트로 축소하도록 승인했다. 과거 reference 문서보다 이번 결정을 우선한다. 최대 128, 트리밍 금지, 확인 입력, Argon2id는 유지한다.
- auth.js, seed.js, AuthView.vue의 검증/안내, README와 수동 확인 절차, 인증 서비스 경계 테스트를 8자 기준으로 변경했다. docs/report/와 원본 기준 문서는 수정하지 않았다.
- 사용자 요청으로 로컬 demo01~demo04 및 연결 목표/세션/메모를 삭제하고 인증 세션을 폐기했다. test001~test004를 신규 생성했다. 계정 교체는 한 트랜잭션으로 반영했고 각 계정에 목표 4개·완료 세션 12개를 준비했다. 비밀번호 원문은 소스/문서에 기록하지 않는다.

## QA-01 — 보관 목표 DELETE 거절 (2026-12-18)

- 사용자 QA 수정 요청에 따라 FR-02-04의 보관 목표 영구 삭제 미제공을 명확한 우선 규칙으로 적용했다. 이전 구현 기록의 '보관 목표도 무이력 삭제' 결정은 이 수정으로 대체한다.
- backend/src/services/domain.js에서 재활성화 이외 목표 상태 변경은 ACTIVE 조건을 검사한다. 보관 목표 DELETE는 이력 유무와 관계없이 409 STATE_CONFLICT, 데이터 보존. 재활성화 후 무이력 목표 삭제는 허용한다.
- backend/tests/study.test.js의 반복 DELETE 기대값을 거절로 정정하고 무이력 보관 목표 삭제 회귀 사례를 추가했다. docs/report/는 수정하지 않는다.

## QA-02 — 만료 인증 세션 정리 (2026-12-18)

- backend/src/middleware/session-store.js의 pruneExpired()가 요청 재방문 없이도 유휴/절대 만료 행을 삭제한다. 정리와 폐기 표식 생성은 BEGIN IMMEDIATE 트랜잭션으로 수행한다. 유효 세션은 보존하며 늦은 set/touch로 부활하지 않는다. 만료된 폐기 표식도 제거한다.
- backend/src/server.js에서 시작 시 즉시 실행하고 매시간 실행한다. 타이머는 unref하며 종료/시작 실패 시 해제하고, 주기 작업 실패는 민감 정보 없이 SESSION_CLEANUP_FAILED로 기록한다.
- 인증 전 CSRF 부트스트랩 세션 생성은 유지한다. 쿠키 없는 25회 요청이 서로 다른 세션 25개를 만드는 것은 예상 동작이며 쿠키 재사용 시 같은 행을 사용한다. 미인증 세션은 최대 7일 후 정리 대상이고, 물리 삭제는 다음 주기(최대 약 1시간 추가) 또는 재기동 시 처리한다. 폐기 표식은 정리 시점부터 14일 추가 보관된다. 즉시 행 수 상한이나 로그인 제한 기능을 추가한 것은 아니다.

## Docker 재확인 및 실행 검증 (2026-12-18)

- Docker 데몬 재연결 성공: Docker Desktop 서버/클라이언트 29.9.3, linux/amd64.
- `docker compose -p pomodoro-qa build app` 성공. Node 24.21.0 이미지에서 npm ci, SQLite/Argon2id native 로딩 및 Vue 빌드 통과.
- scripts/docker-smoke.mjs는 무작위 이름/포트/시크릿과 전용 볼륨을 사용하는 재현 스크립트다. Vue 정적 응답, 가입/로그인, 목표 생성, 컨테이너 삭제/재생성 후 기존 쿠키 인증 및 목표 데이터 유지, 보관 목표 DELETE 거절을 확인했다. 사용한 컨테이너/볼륨은 finally에서 정리했다. 실제 로컬 DB/계정은 사용하지 않았다.
- README의 과거 Docker 연결 실패/미검증 상태를 갱신했다. 실제 외부 TLS/JCloud는 계속 미실행이다. docs/report/는 변경하지 않았다.

## 메뉴 브라우저 방문 기록 연결 (2026-12-18)

- 사용자 신고: 내부 view ref만 변경하여 메뉴 이동이 브라우저 방문 기록에 남지 않고 뒤로가기 시 사이트를 이탈했다.
- Vue Router 4.6.5(Vue ^3.5 호환)를 명시 버전으로 추가했다. router.js의 createWebHistory와 App.vue의 route 기반 화면 선택으로 /, /goals, /history, /focus를 연결했다. main.js는 라우터 초기 준비 후 앱을 마운트한다.
- 목표 상태와 기록 필터를 query로 저장하여 새로고침/탐색 시 유지한다. 메뉴 이동은 router.push, 중복 목적지는 새 기록을 추가하지 않는다. 미로그인 직접 접속 시 기존 인증 화면을 보여주며 로그인 후 요청 경로를 유지한다. 잘못된 경로는 /로 이동한다.
- 공유 집중 상태는 App.vue에 유지하고 라우트 변경으로 세션을 취소/초기화하지 않는다. 라우트 변경 시 모달/안내를 닫고 본문에 포커스를 이동하며 스크롤 복원을 적용한다.
- 서버의 기존 SPA fallback으로 깊은 경로의 정적 서빙을 확인했다. 백엔드 API/DB 변경 없음. docs/report/ 수정 없음.

## JCloud 배포 준비 점검 (2026-12-18)

- 사용자 요청으로 읽기 전용 SSH 점검만 수행했다. 별칭의 누락된 .pe IdentityFile로 실패한 뒤, 존재하는 .pem 키를 명시하여 접속했다. 키 본문/시크릿은 출력하지 않았고 SSH 설정을 변경하지 않았다.
- Ubuntu26.04.1, 4 CPU, RAM3903MiB, 디스크 약16GB여유, IP10.0.4.153, Docker29.10.2/Compose5.8.1 확인. ubuntu 직접 Docker는 권한 거절, sudo -n docker는 성공. 컨테이너 없음, 7777 외 웹 수신 없음, UFW inactive. nginx/caddy 미발견, git 있음.
- docs/jcloud-deployment.md에 포트/운영 변수/인증서 제약/승인 후 push·배포·신규 DB·외부 검증 절차를 작성했다. 저장소 remote는 아직 없다.
- deploy/compose.jcloud-check.yaml은 외부44153→VM3000 확인 시 명시적으로 VM IP에 포트를 공개한다. production의 HTTPS 거절을 유지하여 HTTP400 도달 확인만 제공하며 로그인용 HTTP 예외는 추가하지 않았다. 실제 서버에서 사용하지 않았다.
- 공유 도메인 인증서/개인 키 사용 권한과 JCloud TLS 제공 여부는 확인되지 않았다. 외부80/443 없는 포워딩만으로 ACME 자동 발급을 가정하지 않는다. TLS 방식 확정 전 프록시 패키지/서비스는 설치하지 않았다.
- 실제 SSH 배포, git push, 파일 복사, 컨테이너/방화벽 변경은 사용자 승인 대기다. docs/report/는 수정하지 않았다.

## UX-1 — 복귀 화면의 기본 목표 선택 (2026-12-18)

- 문제(UX 평가): 재로그인·새로고침 시 대시보드가 가장 최근에 **생성한** 활성 목표를 기본 선택하여, 실제로 공부한 목표의 "다음에 할 일" 대신 "아직 완료한 학습이 없어요"를 보여 줬다. 누적 집중 횟수와 모순되어 F-06 맥락 복원 목적을 약화했다.
- frontend/src/App.vue: refresh()에서 선택 목표가 유효한 ACTIVE 목표가 아니면 이미 받아 온 목표별 context의 latestCompletedSession.completedAt이 가장 최근인 ACTIVE 목표(lastStudiedGoal)를 선택한다. 완료 이력이 없으면 기존처럼 목록 첫 ACTIVE 목표로 대체한다. 진행 중 세션의 목표 우선 규칙은 유지한다.
- 로그아웃과 401 처리 시 selectedId를 초기화하여 같은 페이지에서 재로그인해도 이전 선택이 남지 않는다.
- frontend/src/components/ReturnContext.vue: 선택 목표에 완료 기록이 없을 때 "이 목표는 아직 완료한 집중이 없어요"와 목표명을 표시해 전체 기록이 없는 것으로 오해하지 않게 했다. 목표가 하나도 없을 때의 문구는 별도로 둔다.
- API/DB/백엔드 변경 없음. 추가 요청 없음(기존 refresh의 /goals/:id/context 결과 재사용).

## UX-2 — 25분 경과 알림과 완료 기한 표시 (2026-12-18)

- 문제(UX 평가): 25분이 지나도 소리·브라우저 알림·탭 제목 변화가 없었다. 완료는 시작 후 55분 전에 사용자가 직접 눌러야 기록되므로 다른 탭에서 공부하던 사용자가 완료 시점을 놓쳐 세션이 만료될 수 있었다.
- frontend/src/services/focus-alert.js(신규): prepareAlerts()는 "집중 시작" 클릭(사용자 제스처)에서 Web Audio 컨텍스트를 준비하고, 알림 권한이 미결정(default)일 때만 요청한다. alertReady()는 880Hz 비프 2회를 재생하고, 권한이 허용되어 있고 탭이 숨겨진 경우에만 Notification을 띄운다. 오디오/알림 미지원·거부 시 조용히 생략한다.
- frontend/src/App.vue: 서버 기준 시각(now)으로 focusPhase(idle/running/ready/expired)를 계산한다. 탭 제목은 진행 중 `MM:SS 집중 중 · 이음`, 완료 가능 시 `완료를 눌러 주세요 (HH:MM까지) · 이음`, 그 외 원래 제목이다. 알림은 이 페이지가 running→ready 전환을 직접 관찰한 경우에만 1회 실행하며, 이미 완료 가능 상태인 세션을 새로고침으로 열었을 때는 반복하지 않는다.
- frontend/src/components/FocusTimer.vue, services/api.js(formatClock): 진행 중 안내에 완료 가능 시각(시작+25분), 완료 대기 안내에 완료 기한 시각(시작+55분)을 Asia/Seoul 기준으로 표시한다.
- 한계: 백그라운드 탭의 타이머는 브라우저가 지연시킬 수 있어 알림이 수십 초 늦을 수 있다. 서버 푸시/서비스 워커 알림은 범위 밖이다. API/DB/업무 규칙 변경 없음.

## UX-3 — 학습 기록의 취소·만료 카드 설명 (2026-12-18)

- 문제(UX 평가): 학습 기록에서 COMPLETED 카드만 메모 영역이 있고 CANCELLED/EXPIRED 카드는 배지 외 내용이 비어 있어, 왜 누적 집중에 포함되지 않았는지 알 수 없었다. 만료 카드의 시각은 endedAt(시작+55분)이 표시되어 실제 학습 시작 시각과 달랐다.
- frontend/src/views/HistoryView.vue: 상태별 설명(reasons)을 추가했다. 진행 중 "25분이 지나면 완료할 수 있어요", 취소 "중간에 취소한 집중이에요. 누적 집중 횟수에는 포함되지 않아요.", 만료 "시작 후 55분 안에 완료를 누르지 않아 만료됐어요. 누적 집중 횟수에는 포함되지 않아요."
- 시각 표시: 완료 카드는 완료 시각(endedAt), 그 외 카드는 `… 시작`으로 startedAt을 표시한다.
- API/DB/업무 규칙 변경 없음.

## UX-4 — 다시 열었을 때의 만료 안내 (2026-12-18)

- 문제(UX 평가): 만료 안내는 같은 페이지를 열어 둔 채 완료 기한을 넘긴 경우에만 표시됐다. 탭을 닫았다가 다시 열거나 다시 로그인하면 진행 중이던 집중이 사라진 이유를 알 수 없었다.
- frontend/src/App.vue: 최초 로드(/auth/me 성공)와 로그인 직후 announceMissedExpiry()가 `GET /api/focus-sessions?limit=1`로 가장 최근 세션을 조회한다. 상태가 EXPIRED이고 이 브라우저에서 아직 안내하지 않은 세션이면 "…에 시작한 집중(목표명)은 55분 안에 완료하지 않아 만료됐어요. 학습 기록에 남아 있으며 새 집중을 시작할 수 있어요."를 표시한다.
- 안내한 세션 id는 localStorage `pomodoro.expiredSeen.<userId>`에 저장하여 새로고침 시 반복하지 않는다. 페이지 안에서 기존 만료 안내가 나간 경우에도 같은 키에 기록한다. 저장소 사용 불가 시 안내만 반복될 수 있고 기능에는 영향이 없다. 브라우저별 기록이므로 다른 기기에서는 한 번 더 표시될 수 있다.
- 이 조회는 안내용 부가 요청이라 실패해도 무시하고, 실제 오류는 이후 상태 조회에서 보고한다. 조회는 읽기 전용이며 만료 영속화(SD-11)는 기존과 같이 변경 API에서만 일어난다. API/DB 변경 없음.

## UX-5 — 가입 후 자동 로그인, 로그인 만료 안내, 하단 버튼 정리 (2026-12-18)

- 가입 후 자동 로그인: frontend/src/App.vue authenticate()가 `POST /api/auth/register` 성공 후 같은 자격 증명으로 기존 `POST /api/auth/login`을 호출한다(로그인 시 세션 재생성 규칙 유지). API 계약 변경 없음. 자동 로그인이 실패하면 기존과 같이 가입 완료 안내와 로그인 폼을 보여 준다. 가입 직후 "가입을 마쳤어요. 집중하고 싶은 첫 학습 목표를 추가해 보세요."를 표시한다.
- 로그인 만료 안내: 로그인·/auth/me 성공 시 localStorage `pomodoro.signedIn`을 기록하고, 직접 로그아웃 및 사용 중 401 처리 시 지운다. 앱을 열 때 /auth/me가 401인데 이 표시가 남아 있으면 로그인 폼에 "로그인 유지 시간이 지나 로그아웃되었어요. 다시 로그인하면 이어서 학습할 수 있어요."를 보여 준다. 서버 측 7일 유휴/14일 절대 만료 정책은 변경하지 않았다. 다른 탭에서 로그아웃한 뒤 이 탭을 새로 여는 경우 등은 구분하지 못할 수 있다(표시는 인증 정보가 아닌 안내용).
- 하단 "최신 상태 확인" 버튼 제거: 상태는 이미 30초 주기·탭 복귀·포커스·온라인 복귀 시 자동 재조회된다. 오류 안내의 "상태 다시 조회" 버튼은 유지한다.
- README 개발 실행 안내와 docs/manual-verification.md 기대 결과를 UX-1~5에 맞게 갱신했다.

## 명시적 HTTP 배포 모드 (2026-12-18, Claude Code — JCloud 배포 인계 후)

- 배경: 사용자가 HTTP를 먼저 배포하는 방향을 정했다. 기본 production은 HTTPS Origin, `__Host-`+Secure 쿠키, HTTP 400을 강제하므로 외부 HTTP에서는 동작하지 않는다.
- backend/src/config.js: `HTTP_DEPLOYMENT=1`을 추가했다.
  - production에서만 허용한다. development·test나 `DEV_CONTAINER_HTTP`와 함께 쓰면 거절한다.
  - 정확한 http Origin 1개만 허용하고, `TRUST_PROXY`를 지정하면 거절한다.
  - 새 플래그 `secure`(= production && !httpDeployment)를 둔다.
  - 쿠키 이름은 Secure면 `__Host-pomodoro.sid`, HTTP 배포면 `pomodoro-<공개포트>.sid`, 개발이면 `pomodoro.sid`다.
- backend/src/app.js, routes/auth.js:
  - HSTS, CSP upgrade-insecure-requests, HTTPS 강제, 쿠키 Secure, 로그아웃 clearCookie를 `config.production` 대신 `config.secure` 기준으로 바꿨다. 기본 production의 동작은 같다.
  - HTTP 배포 모드에서는 helmet COOP를 끈다. 로컬 비보안 컨텍스트 브라우저 점검에서 브라우저가 이 헤더를 무시하면서 페이지마다 콘솔 오류를 남기는 것을 발견했다.
- deploy/compose.http.yaml: production + HTTP_DEPLOYMENT, `APP_ORIGINS` 필수, `TRUST_PROXY` 비움, 포트 `!override` `${HTTP_PUBLISH_IP}:${HTTP_PUBLISH_PORT:-3000}:3000`.
- scripts/http-smoke.mjs: 실행 중인 서버(로컬 Docker 또는 JCloud)에 대한 HTTP 배포 점검.
  - 1단계 점검 항목: 화면 경로, 쿠키 속성, CSRF Origin, 가입·로그인·세션 재발급, 목표·집중·복원, 타인 404와 데이터 불변, 보관 DELETE 409, 로그아웃 폐기.
  - `--after-recreate`: 같은 쿠키와 데이터가 유지되는지 확인한다.
  - 쿠키와 비밀번호를 출력하지 않는다. 상태 파일은 저장소 밖에 0600 권한으로 둔다.
- 변경하지 않음: API 21개, DB, 비밀번호·소유권·시간·메모 규칙, Vue 화면(UX-1~5), 기본 compose.yaml, Dockerfile.
- docs/jcloud-deployment.md를 HTTP 우선 절차로 갱신했고 README 환경변수·Docker 절에 반영했다.
- 아직 하지 않음: JCloud 서버 변경, GitHub push. 사용자 승인 대기.

## 일반 사용자용 설명서 (2026-12-18)

- docs/user-guide.md를 신규 작성했다. 실제 AuthView/App/FocusTimer/ReturnContext/HistoryView/focus-alert 화면·동작을 확인하여 버튼 이름과 사용자 흐름을 반영했다.
- 가입 자동 로그인, 최근 목표 선택, 목표 관리, 명시적 완료 25~55분 경계, 알림 조건, 메모 최신성, 상태별 기록, KST, 재접속/오류 대응을 사용자 언어로 설명했다.
- 배포 안내의 HTTP 주소를 접속 링크로 넣고 암호화/알림 제한을 명시했다. 개발 명령·실제 계정 비밀번호는 포함하지 않았다. 서비스 외부 재접속 검증을 새로 실행한 것은 아니다.
- docs/report/와 다른 작성자의 파일은 수정하지 않았다.

## P1 작업 단위

- KST 날짜·자정·날짜 이동·월요일 시작 주간을 공통 계산한다. P1 핵심 테스트에서 날짜 경계 검증 완료.

## P1 작업 단위

- 기존 사용자·집중·인증 세션을 보존하면서 복귀 안내와 완료 집계 인덱스를 추가한다. v1 업그레이드 검증 완료.

## P1 작업 단위

- 새 history 조회는 시작 시각/ID 정렬, 상태·목표 필터, 총건수·페이지 보정, 연결 메모를 제공한다. 기존 세션 목록 계약은 유지한다.

## P1 작업 단위

- GET /api/history에 인증·쿼리 검증을 적용한다. 페이지당 10개 고정, status/sort/page/goalId를 지원한다.

## P1 작업 단위

- 완료만 KST 날짜별 집계하고 0건 날짜도 채운다. 월요일 시작 현재 주 완료·25분 환산 시간·활동일을 반환한다.

## P1 작업 단위

- GET /api/statistics는 본인 인증과 최대366일의 실제 날짜 검증을 적용한다. 기본 기간은 오늘까지28일.

## P1 작업 단위

- 마지막 완료와 KST 날짜 차이가3일 이상인 새 완료에 복귀 안내를 생성한다. 첫 완료 제외, 안내 확인 상태를 서버에 저장한다.

## P1 작업 단위

- 집중 완료와 복귀 안내 생성을 같은 쓰기 트랜잭션에 연결한다. 기존 완료 응답 계약은 변경하지 않는다.

## P1 작업 단위

- P1 history/statistics/return-feedback 경로를 앱에 연결하고 안내 확인 변경은 인증·소유권·CSRF로 보호한다.

## P1 작업 단위

- backend/tests/p1.test.js 핵심4사례 통과 기록을 남겼다. 배포는 Claude 담당으로 이번 작업에서는 수행하지 않는다.

## P1 화면 작업 단위

- 페이지/상태/정렬의 URL 입력을 안전하게 해석하고 잘못된 값은 기본 표시값으로 처리한다.

## P1 화면 작업 단위

- 기록에 10개 페이지, 처음/이전/번호/다음/마지막, 상태·정렬·목표 필터를 제공한다. 필터 변경 시1페이지, URL/뒤로가기 유지, 목록별 메모 조회를 제거했다. Chromium 검증 통과.

## P1 화면 작업 단위

- KST 월별 일간 막대·현재 주 집계·완료 시간/활동일을 제공한다. 월 이동과 URL 직접 접근, 빈 기록, 로딩/오류 상태를 구현했다.

## P1 화면 작업 단위

- 학습 통계 /statistics 경로를 추가했다. 기존 P0 메뉴 URL은 유지한다.

## P1 화면 작업 단위

- 포인트/공백 벌점 없이 복귀 완료를 응원하고 확인 버튼으로 안내를 닫는다. 사용자 텍스트는 Vue 안전 바인딩으로 표시한다.

## P1 화면 작업 단위

- 대시보드는 최신 ACTIVE4개와5개 이상 더보기를 제공한다. 목록 밖 선택/진행 세션 유지. 통계 메뉴·복귀 안내 확인·기록 목표 필터 URL을 연결하고 Claude UX1~5는 유지했다.

## P1 화면 작업 단위

- 통계 일간 막대와 페이지 버튼, 복귀 배너,4개 메뉴의 모바일 레이아웃을 추가했다. 390px Chromium 통계 화면 가로 넘침 없음.

## P1 검증/안내 작업 단위

- P1 Chromium 검증 스크립트와 결과를 추가하고, 기존 Claude UX 브라우저 회귀도 통과했다. 테스트4개 추가 후 전체51개 통과, 빌드 통과.

## P1 검증/안내 작업 단위

- README/사용자 설명서/수동 확인 절차에 최신4개·페이지10개·통계·3일 복귀와 DBv2를 반영했다. 보고서와 사용자 수정 reference는 제외했다.

## P1 최종 인계

- 요청한P1과목록 개선을20개 작업 단위로 기록했다. 마지막은 docs/p1-handoff.md의 API/DBv2/백업·롤백/Claude배포 안내다.
- 구현 범위: 날짜별·현재주 통계,3일 복귀 안내/서버 확인,대시보드최신4개/더보기,시작 시각 정렬·상태/목표 필터·10개 페이지.
- 실제51개 자동화/빌드/P0와P1 Chromium 확인 통과. 불필요한 부하·다기기 확장 검증은 수행하지 않았다.
- 사용자가 작업 중 정리한 reference의 삭제/신규 파일, CLAUDE.md, docs/report*, 보고서PDF는 보존하고이번커밋에 포함하지 않는다. 서버배포/SSH/push는 수행하지 않았다.

## 타이머 확장 작업 단위

- 집중 기본25분·휴식5분과 집중종료후30분 유예를 공통정책으로 정의. 사용자가 가변시간 도입을 승인하여 고정25분 조건을 확장했다.

## 타이머 확장 작업 단위

- 세션별 저장된 집중시간으로 완료가능·만료·실효상태를 일관되게 계산한다.

## 타이머 확장 작업 단위

- 집중1~180분/휴식1~60분/알람ONOFF/음량0~100 검증과 기본값을 정의한다.
