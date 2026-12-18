# 이음 — Pomodoro 학습 지원 웹 서비스

학습을 잠시 쉬었더라도 지난 완료 기록과 다음 행동 메모를 확인하고, 자신의 속도로 다시 시작할 수 있도록 돕는 개인 학습 서비스입니다.

Vue 3·Express·SQLite로 구현했으며, P0(F-01~F-06), P1(F-07~F-08), 사용자 정보·개인설정·휴식 타이머·사이트 내 사용 가이드를 제공합니다.

## 서비스 접속 및 빠른 체험

**서비스 주소: [이음 접속하기](http://s.jedutools.io:44153)**

별도 설치 없이 브라우저에서 접속합니다. 처음이라면 회원가입 후 자동 로그인되며, 상단 **사용 가이드** 메뉴에서 사용 순서와 자주 묻는 질문을 확인할 수 있습니다. 자세한 안내는 [사용자 설명서](docs/user-guide.md)에도 있습니다.

> 현재 서비스 주소는 HTTP입니다. 통신이 암호화되지 않으므로 다른 사이트의 비밀번호를 재사용하지 말고, 목표와 메모에 민감한 정보를 입력하지 마세요. HTTPS 적용은 확인되지 않았습니다.

### 약 2~3분 안에 핵심 기능 확인하기

기본값은 집중 25분·휴식 5분이지만, 개인설정을 이용하면 긴 대기 없이 전체 흐름을 확인할 수 있습니다.

1. 회원가입하거나 로그인하고, **사용자 이름 → 개인설정**을 엽니다.
2. 집중 시간을 직접 **1분**, 휴식 시간을 **1분**으로 입력하고 **설정 저장**을 누릅니다.
3. 대시보드에서 목표를 추가·선택하고 **집중 시작**을 누릅니다.
4. 1분이 지나면 **집중 완료**를 누릅니다. 자동 완료되지 않으며, 표시된 마감 시각 전에 직접 눌러야 기록됩니다.
5. 다음에 할 일을 메모하고 저장하거나 **메모 없이 넘어가기**를 누릅니다.
6. 휴식 타이머가 시작됩니다. 새로고침해도 복원되며, 1분 후 다음 집중 시작 또는 종료를 선택할 수 있습니다.
7. **학습 기록·학습 통계**에서 저장 결과를 확인합니다. 다시 로그인해도 기록과 메모가 유지됩니다.

집중·휴식 중에는 설정 시간을 바꿔도 현재 타이머의 길이는 유지됩니다. 짧은 시연은 타이머를 시작하기 전에 설정하세요.

### 준비된 기록을 둘러볼 때

별도로 시연 계정을 안내받았다면 아래 순서로 확인할 수 있습니다. 계정 정보는 별도 제출 자료로 제공하며, **이 README 갱신 작업에서 시연 계정을 생성하지는 않았습니다.**

| 확인 화면 | 살펴볼 기능 |
| --- | --- |
| 대시보드 | 최근 학습·메모·누적 완료, 활성 목표가 5개 이상일 때 최신 4개와 더보기 |
| 학습 목표 | 목표 생성·수정, 보관 목표 조회·재활성화, 이력 없는 활성 목표 삭제 |
| 학습 기록 | 페이지당 10개, 목표·상태 필터, 최신순·오래된 순, 완료·취소·만료 구분 |
| 학습 통계 | 월별 날짜별 완료 횟수, 이번 주 집중 시간·활동일 |
| 사용자 정보·개인설정 | 프로필, 집중 시간 버튼·직접 입력, 휴식 시간, 알람 설정 |

공용 시연 계정은 여러 사용자의 변경과 타이머 상태가 서로 영향을 줄 수 있습니다. 독립적인 기능 시험에는 새 계정을 이용하세요. 로컬에서 준비 데이터를 만드는 방법은 아래 **DB와 시연 데이터**를 참고하세요.

## 구현 및 검증 상태

- API는 총 **32개**입니다: P0 21개 + P1 4개 + 사용자 정보·개인설정·휴식 7개.
- 백엔드 자동화 테스트 **55개 통과**, Vue 빌드 및 Chromium P0·P1·설정/휴식·사용 가이드 흐름을 확인했습니다. 상세 명령과 결과는 [검증 기록](docs/test-results.md)을 참고하세요.
- 기존 버전의 Docker 빌드·컨테이너 재생성 후 데이터/인증 영속성은 확인했습니다. 사용자 설정·휴식·가이드 변경 이후 이미지의 빌드와 운영 배포는 별도 확인 대상입니다.
- HTTP 배포는 사용자 확인 완료입니다. 이 문서는 배포 서버에 접속해 최신 커밋 반영 여부를 재검증한 결과는 아닙니다. 실제 소리·OS 알림, HTTPS, Safari/Firefox와 실제 모바일 기기 검증은 구분해서 확인해야 합니다.

## 기능과 규칙

| 기능 | 구현 내용 |
| --- | --- |
| 인증 | 가입·로그인·로그아웃·내 정보, Argon2id, SQLite 영속 세션, CSRF |
| 목표 | 생성·조회·수정·삭제/보관·재활성화, 본인 소유권 검사 |
| 집중 | 기본25분, 15/25/40/50분 버튼·직접 입력, 새로고침 복원, 명시적 완료·취소·만료 |
| 메모 | 목표별 최신 완료 세션의 선택적 한 줄 메모, 수정·삭제 |
| 복귀 | 전체 누적 완료 수·마지막 완료 KST 날짜, 목표별 최근 완료/메모, 3일 이상 공백 후 완료 안내 |
| 통계(P1) | 날짜별 완료 수·완료 세션에 저장된 설정 시간 합계, 월별 조회, 월요일 시작 이번 주 완료·활동일 |
| 목록 개선 | 대시보드 최신 활성 목표4개/더보기, 기록10개 페이지·목표/상태 필터·시작 시각 정렬 |
| 사용자 정보·개인설정 | 아이디·가입 시각·누적 완료/집중 시간, 집중·휴식 시간과 알람을 계정별 저장 |
| 휴식 | 완료·메모 후 휴식 시작, 새로고침·재로그인 복원, 끝나면 같은 목표로 계속 또는 종료 |
| 사용 가이드 | `/guide`에서 첫 사용 7단계와 자주 묻는 질문 5개 안내 |

- ID: 영문·숫자·밑줄 4~20자, 대소문자 무시 중복 검사. 비밀번호: 8~128 Unicode 코드 포인트, 공백 보존.
- 인증: 유휴 7일 또는 로그인 후 절대 14일에 만료. 로그인 실패 횟수 잠금은 사용자 결정에 따라 적용하지 않습니다.
- 사용자당 진행 세션 최대 1개. **설정한 집중 시간 이상, 집중 시간+30분 미만**에 명시적으로 완료해야 하며 정확히 마감부터 만료됩니다. 기본25분에서는 기존25~55분 규칙입니다. 완료만 누적합니다.
- 활성 목표에 세션 이력이 있으면 삭제 대신 보관합니다. 보관 목표는 이력 유무와 관계없이 DELETE를 거절하며, 무이력 목표를 삭제하려면 먼저 재활성화해야 합니다. 진행 중 목표는 보관/삭제를 거절합니다.
- 메모는 트리밍 후 200 코드 포인트 이하, 한 줄입니다. 빈 값은 삭제합니다. 과거 완료 세션·보관 목표의 메모는 읽기 전용입니다.
- 최신 완료 세션에 메모가 없으면 과거 메모를 대신 표시하지 않습니다.
- 사용자 정보에서 개인설정을 엽니다. 집중1~180분, 휴식1~60분 정수, 알람 ON/OFF·음량0~100을 계정에 저장합니다. 기본25분/5분/ON/60입니다. 진행 중인 타이머의 시간은 변경하지 않습니다.
- 완료 후 메모를 저장하거나 생략하면 휴식이 시작됩니다. 휴식 후 계속하면 같은 목표에 새 집중을 시작하고, 종료하면 대시보드로 돌아갑니다. 휴식은 완료 횟수·집중 통계에 포함하지 않습니다.
- 일시정지, AI, 게임화, 소셜 로그인, 계정 탈퇴는 포함하지 않습니다.

## 기술 및 구조

Vue 3 + Vite + JavaScript / Node.js 24 LTS + Express 5 / SQLite + better-sqlite3 / express-session / Argon2id / node:test + Supertest입니다. Playwright는 선택적인 브라우저 확인 도구로만 사용합니다. 버전은 package.json과 package-lock.json으로 고정합니다.

```text
backend/src/
  app.js, server.js, config.js   # 앱, 프로세스 진입점, 환경 검증
  db/                           # 스키마·v2~v5 변환(migrate.js)·초기화·시연 데이터
  middleware/                   # SQLite 인증 스토어·CSRF·인증
  routes/                       # 인증/목표/세션/메모/요약, 기록·통계·복귀 안내, 계정·휴식 API
  services/                     # 업무 규칙·트랜잭션·입력 검사
backend/tests/                  # node:test + Supertest
frontend/src/
  App.vue                       # 화면 상태와 API 흐름 연결
  components/, views/           # 공통 UI·화면
  assets/, styles.css           # SVG·디자인 토큰·반응형 스타일
  services/api.js               # CSRF·서버 시각·공통 응답 처리
scripts/                        # 로컬 환경 생성·브라우저 확인
Dockerfile, compose*.yaml       # 단일 앱 컨테이너·영구 볼륨
```

디자인은 사용자가 제공한 [Figma Make 참고 자료](docs/design/figma-make-reference/)의 기본 ‘이음 오리지널’ 시안을 Vue로 구현했습니다. React 앱이나 localStorage 모의 인증을 통합하지 않았습니다. 폰트는 외부 CDN 대신 로컬 번들로 제공하며 [폰트 라이선스](frontend/public/licenses/)를 포함합니다.

## 로컬 실행 — Linux / WSL

Node.js **24.x**와 npm이 필요합니다. 확인한 환경은 Node 24.21.0, npm 11.19.0입니다. 별도 SQLite 서버는 필요하지 않습니다.

저장소 루트에서 최초 한 번 실행합니다.

```bash
npm ci
npm run setup
npm run db:init
```

`setup`은 `.env`가 없을 때만 개발 설정과 임의 생성한 시크릿을 저장합니다. 기존 `.env`는 덮어쓰지 않습니다. 이미 `.env.example`을 수동 복사했다면 빈 `SESSION_SECRET`에 충분히 긴 임의 값을 직접 설정해야 합니다. `.env`와 `data/`는 Git에서 제외합니다.

### 개발 모드

터미널 두 개를 열어 각각 실행합니다.

```bash
# 터미널 1: API (http://127.0.0.1:3000)
npm run dev:api
```

```bash
# 터미널 2: Vue (http://127.0.0.1:5173)
npm run dev:web
```

브라우저에서 **http://127.0.0.1:5173**에 접속합니다. Vite가 `/api`를 3000번 서버로 프록시합니다. 가입하면 바로 로그인되어 목표를 생성할 수 있습니다. 5173 포트가 사용 중이면 다른 포트로 자동 이동하지 않고 실패합니다.

### 빌드한 화면과 API를 하나의 서버에서 실행

```bash
npm run build
npm start
```

**http://127.0.0.1:3000**에서 이용합니다. 화면 수정 후 이 방식으로 확인하려면 다시 빌드해야 합니다. 서버 종료는 `Ctrl+C`입니다. 두 실행 방식 모두 같은 `DB_PATH`를 사용합니다.

### 메뉴 주소와 브라우저 탐색

Vue Router의 브라우저 방문 기록을 사용합니다. `/`는 대시보드, `/goals`는 목표, `/history`는 기록, `/statistics`는 학습 통계, `/guide`는 사용 가이드, `/focus`는 집중 화면입니다. 메뉴 이동 후 뒤로가기·앞으로가기와 새로고침이 해당 화면을 유지합니다. 보관 탭은 `/goals?status=ARCHIVED`, 목표별 기록은 `/history?goalId=목표ID`로 공유할 수 있습니다. 인증이 필요한 주소에 미로그인 접속하면 로그인 폼이 표시되며 로그인 후 해당 메뉴가 열립니다. Express는 이 경로들을 Vue 진입점으로 제공합니다. 별도 프록시로 정적 화면을 제공한다면 동일한 SPA fallback이 필요합니다.

### 환경변수

| 변수 | 개발 기본값 / 설명 |
| --- | --- |
| `NODE_ENV` | `development`; 운영은 `production` |
| `SESSION_SECRET` | 최소 32바이트 필수. 변경하면 기존 쿠키가 무효화됩니다. |
| `HOST` / `PORT` | `127.0.0.1` / `3000` |
| `DB_PATH` | `data/pomodoro.sqlite`; 상대 경로는 저장소 루트 기준 |
| `APP_ORIGINS` | 허용 Origin 목록. 개발 기본 3000·5173의 localhost/127.0.0.1 |
| `TRUST_PROXY` | 기본 미신뢰. 운영 프록시의 실제 IP 또는 `loopback`을 명시 |
| `DEV_CONTAINER_HTTP` | 로컬 Compose override 전용 `1`. 운영에서는 설정 시 기동 거절 |
| `HTTP_DEPLOYMENT` | TLS 없는 공개 HTTP 배포 전용 `1` (`deploy/compose.http.yaml`). production에서만, http Origin 1개, `TRUST_PROXY` 금지. 쿠키 `pomodoro-<공개포트>.sid`(Secure 아님). 전송이 암호화되지 않음 |
| `HTTP_PUBLISH_IP` / `HTTP_PUBLISH_PORT` | `deploy/compose.http.yaml`의 VM 공개 주소/포트 (JCloud: `10.0.4.153` / `3000`) |

`PORT`를 바꾸면 `frontend/vite.config.js`의 프록시 대상과 `APP_ORIGINS`도 맞춰야 합니다. 운영 모드는 HTTPS 출처·보안 쿠키를 강제하며 신뢰한 프록시의 `X-Forwarded-Proto: https` 또는 실제 TLS 연결이 필요합니다. 실제 JCloud 프록시·포트·인증서는 별도 확인 대상입니다.

### DB와 시연 데이터

서버 시작 또는 `npm run db:init`으로 스키마를 생성합니다. 현재 스키마는 **v5**이며 기존 v1/v2 DB는 자동 업그레이드됩니다. 중요한 기존 DB는 실행 전에 일관된 방식으로 백업하세요. 재실행은 기존 데이터를 삭제하지 않습니다. 버전은 SQLite `user_version`으로 관리합니다. DB를 새로 만들려면 서버를 종료하고 다른 `DB_PATH`를 지정하세요. 실행 중인 SQLite/WAL 파일을 임의 삭제하지 마세요.

새 시연 계정을 준비하려면 터미널에서 값을 입력합니다. 비밀번호를 명령줄 히스토리에 직접 적지 않습니다.

```bash
read -rp '시연 아이디: ' DEMO_USERNAME
read -rsp '시연 비밀번호 (8~128자): ' DEMO_PASSWORD
printf '\n'
export DEMO_USERNAME DEMO_PASSWORD
npm run db:seed
unset DEMO_USERNAME DEMO_PASSWORD
```

현재 생성 스크립트는 **활성 목표 3개·보관 목표 1개, 과거 완료 세션 12개와 일부 메모**를 만듭니다. 취소·만료 기록, 활성 목표 5개 이상의 더보기, 개인설정 1분/1분은 자동으로 준비하지 않습니다. 필요한 항목은 별도로 준비해야 합니다. 기존 아이디가 있으면 데이터를 변경하지 않고 종료합니다. 계정 정보는 Git이 아닌 별도 제출 경로로 관리하세요.

1~3분 시연에서 바로 완료할 준비 데이터가 필요하면 위 생성 명령만 다음으로 바꿉니다.

```bash
DEMO_READY_SESSION=1 npm run db:seed
```

CLI가 **시작 시각이 25분 전인 진행 세션**을 추가합니다. 생성 후 30분 안에 로그인하여 완료하세요. 이는 시연용 준비 데이터이며 기존 기본25분 시연 데이터를 사용합니다. 사용자 설정에서 직접1분 집중을 선택해 짧게 시연할 수도 있습니다.

## 테스트와 화면 확인

```bash
npm test
```

인증·세션 만료, 권한, 시간 경계, 중복/경쟁, 메모 최신성, KST, 저장 실패 롤백을 검증합니다. 테스트는 독립 DB와 주입 시계를 사용합니다. 로컬 HTTP 포트 사용이 차단된 환경에서는 Supertest 실행 권한이 필요합니다.

선택적인 실제 Chromium 핵심 흐름 확인:

```bash
npx playwright install chromium
npm run build
npm run test:browser
```

이미 설치된 호환 Chromium을 사용할 때는 `CHROMIUM_PATH=/절대/경로/chrome npm run test:browser`로 실행합니다. 스크립트는 임시 메모리 DB와 테스트 시계를 사용하고 `artifacts/`에 캡처를 남깁니다. **제품 DB를 수정하지 않습니다.** 직접 화면 확인 절차는 [수동 확인 체크리스트](docs/manual-verification.md), 실제 실행 결과는 [검증 기록](docs/test-results.md)을 참고하세요.

## Docker

기존 버전에서 로컬 Docker 데몬 연결·이미지 빌드·컨테이너 실행 및 재생성 후 DB/인증 유지를 확인했습니다. 최신 소스로는 아래 명령을 실행해 다시 확인하세요. 외부 HTTPS와 최신 배포 버전의 동작은 별도 검증 대상입니다. Docker Engine/Desktop과 Compose가 실행 중인 환경에서 다음 명령으로 실행합니다.

로컬 HTTP 시연은 명시적인 로컬 override를 사용합니다.

```bash
npm run setup
docker compose -f compose.yaml -f compose.local.yaml up --build -d
```

http://127.0.0.1:3000 으로 접속합니다. 기존 로컬 Node 서버가 같은 포트를 사용한다면 먼저 종료하세요. 컨테이너 내부 앱은 0.0.0.0에 바인딩하지만 호스트 공개는 127.0.0.1로 제한합니다.

```bash
# 상태/로그
docker compose -f compose.yaml -f compose.local.yaml ps
docker compose -f compose.yaml -f compose.local.yaml logs --tail=50 app

# 컨테이너 재생성: 데이터와 로그인 상태가 유지되는지 브라우저로 확인
docker compose -f compose.yaml -f compose.local.yaml up -d --force-recreate

# 종료: 이름 있는 데이터 볼륨은 유지
docker compose -f compose.yaml -f compose.local.yaml down
```

SQLite·인증 세션은 `app-data` 볼륨의 `/app/data/pomodoro.sqlite`에 함께 저장합니다. **`down -v`는 데이터를 삭제하므로 보존할 데이터가 있을 때 사용하지 마세요.** 시연 계정은 UI에서 가입해도 되고, 준비한 환경변수를 전달해 `docker compose ... exec -e DEMO_USERNAME -e DEMO_PASSWORD app node backend/src/db/seed.js`로 생성할 수 있습니다.

자동화한 격리 컨테이너 확인을 재현하려면 다음을 실행합니다. 무작위 이름의 테스트 컨테이너/볼륨을 생성하고, 확인 후 해당 자원만 삭제합니다. 제품 DB는 사용하지 않습니다.

```bash
docker compose -p pomodoro-qa build app
node scripts/docker-smoke.mjs
```

HTTPS 운영은 `compose.yaml`만 사용하고 `.env`의 `APP_ORIGINS`를 실제 HTTPS 주소, `TRUST_PROXY`를 실제 프록시 IP로 설정합니다. TLS를 쓸 수 없는 JCloud 시연은 `compose.yaml` + `deploy/compose.http.yaml`(명시적 HTTP 배포 모드)을 사용하며 절차·보안 제한은 [docs/jcloud-deployment.md](docs/jcloud-deployment.md), 배포 후 점검은 `node scripts/http-smoke.mjs <URL> <저장소 밖 상태 파일>`입니다. HTTPS 역방향 프록시와 인증서는 별도 구성해야 합니다. 로컬 override를 공개 배포에 사용하지 않습니다. Docker 이미지에 비밀값·로컬 DB를 넣지 않고 비루트 사용자로 실행합니다.

## API 사용 및 알려진 한계

- `/api`, 성공 `{ "data": ... }`, 오류 `{ "error": { "code": "...", "message": "..." } }`를 사용합니다. 로그아웃은 204입니다.
- 먼저 `GET /api/auth/me`를 호출해 쿠키와 `X-CSRF-Token`을 받습니다. 미로그인 시 401은 정상입니다. 변경 요청에 같은 쿠키, `X-CSRF-Token`, 허용된 `Origin`을 보내야 합니다. 로그인 후 새 토큰을 사용합니다.
- 목록 `limit`은 기본 20, 최대 1000입니다. 전체 완료 집계는 목록 표시 개수와 무관합니다.
- DB 세션 상태를 바꾸지 않는 GET 실효 만료와, 관련 변경 요청의 만료 정리를 구분합니다. 인증 세션의 활동 시각 갱신은 별개입니다.
- 미인증 `/auth/me`도 CSRF 토큰 보관용 세션을 생성합니다. 같은 쿠키를 보내면 재사용합니다. 서버 시작 시와 매시간 유휴 7일/절대 만료가 지난 행을 정리하며, 폐기 표식은 늦은 요청 방어를 위해 최대 14일 추가 보관합니다. 인증 전 세션은 생성 후 최대 7일입니다.
- 로그인 실패 횟수 제한은 의도적으로 제외했습니다. 외부 HTTPS, 실제 모바일 기기, Safari/Firefox, 다중 프로세스 부하 검증은 아직 없습니다.

[기능 명세](docs/reference/Pomodoro_기능명세서_v1.0_확정범위.md) · [API 명세](docs/reference/Pomodoro_P0_API_명세서1.0_v.md) · [최신 시스템 설계](docs/reference/Pomodoro_시스템설계_통합본_v1.1.md) · [구현·AI 활용 기록](docs/implementation-log.md)

공식 제출 기한은 2026-12-18 23:59 KST입니다. 운영 DB 업그레이드와 최신 버전 배포 시에는 [배포 인계](docs/timer-settings-handoff.md)의 백업·검증·롤백 절차를 따릅니다.


## P1 업데이트와 배포 인계

- `/statistics`에서 월별 날짜별 완료 기록과 이번 주 완료 횟수·기록된 집중 시간·활동일을 확인합니다. KST 기준이며 취소/만료는 제외, 보관 목표 완료는 포함합니다.
- 대시보드는 최근 생성한 활성 목표 최대 4개를 표시하고 5개 이상이면 더보기로 전체 목표에 진입합니다. 기존 선택 목표가 목록 밖이어도 타이머/복귀 맥락은 유지됩니다.
- `/history?page=2&sort=oldest&status=COMPLETED&goalId=1`처럼 페이지·정렬·필터를 주소에 저장합니다. 페이지당 10개이며 필터 변경은 1페이지로 돌아갑니다. 정렬은 시작 시각+ID 기준입니다.
- 마지막 완료일과 새 완료일의 KST 날짜 차이가 3일 이상이면 복귀 안내를 표시합니다. 첫 완료는 제외하며 확인 버튼으로 서버에 확인 상태를 저장합니다. 확인 전에는 다른 기기에서도 안내가 보일 수 있습니다.
- 기존21개 P0 API는 유지하고 P1 조회/확인 API4개를 추가했습니다. `/api/history`, `/api/statistics`, `/api/return-feedback`, `POST /api/return-feedback/:sessionId/acknowledge`.
- 현재 DB 스키마는 v5입니다. v1/v2→v5는 다음 앱 시작 시 자동 적용됩니다. 계정/이력/인증 데이터는 유지하지만 **배포 전 일관된 SQLite 백업**이 필요합니다. [최신 Claude 배포 인계](docs/timer-settings-handoff.md)를 확인하세요. 기존 P1 인계는 과거 v2 기준입니다.
- 추가 브라우저 검증: 빌드 후 `node scripts/p1-browser-smoke.mjs`. 설치된 Chromium을 사용할 때는 기존 방식대로 `CHROMIUM_PATH`를 지정합니다. 임시 메모리DB만 사용합니다.

## 사용자 설정·집중/휴식 업데이트

사용자 이름 → 사용자 정보 → 개인설정에서 집중 빠른 선택(15·25·40·50분) 또는 직접 입력, 휴식 시간, 알람을 설정합니다. 설정은 서버 DB에 저장되며 휴식도 서버 시각으로 복원됩니다. 종료한 휴식은 다시 열지 않으며, 같은 휴식의 이어가기를 재요청해도 새 집중을 중복 생성하지 않습니다.

추가 API는 `GET /api/account/profile`, `GET/PUT /api/account/preferences`, `GET /api/breaks/current`, `POST /api/focus-sessions/:sessionId/break`, `POST /api/breaks/:breakId/continue`, `POST /api/breaks/:breakId/stop`입니다. 기존 집중 응답의 `focusDurationSeconds` 및 완료/만료 시각은 시작 시 저장한 시간에 따릅니다. 기본값은 기존 계약과 같습니다.

새 흐름의 Chromium 확인은 빌드 후 `node scripts/timer-browser-smoke.mjs`로 실행합니다. 필요하면 `CHROMIUM_PATH`를 지정합니다. 실제 소리·OS 알림 출력은 사람이 별도 확인해야 하며 공개 HTTP에서는 Notification이 제한될 수 있습니다. 설정·업그레이드 테스트를 포함한 백엔드55개가 통과했습니다. 이번 변경 이미지의 Docker 빌드·배포는 Claude가 수행합니다.
