# 이음 — Pomodoro 학습 지원 웹 서비스

학습을 잠시 쉬었더라도 지난 기록과 다음 행동 메모를 확인하고, 자신의 속도로 다시 시작할 수 있도록 돕는 개인 학습 서비스입니다. 학습 목표를 선택해 25분 동안 집중하고, 완료 기록과 선택적인 한 줄 메모를 남기는 흐름을 제공합니다.

> **현재 상태: 초기 구현 단계.** DB 스키마, 영속 인증 세션 저장소, 도메인 서비스가 작성되어 있습니다. Express 서버·API 라우트·Vue 화면은 아직 없어 **현재 버전으로 웹서비스를 실행하거나 브라우저에서 이용할 수는 없습니다.** 아래에서 현재 가능한 로컬 확인과 후속 구현용 실행 명령을 구분합니다.

## 서비스 범위

P0 구현 목표는 다음과 같습니다. 아래 목록은 완성된 기능 목록이 아닙니다.

| 구분 | 기능 |
| --- | --- |
| F-01 | 회원가입·로그인·로그아웃, 본인 데이터 접근 권한 |
| F-02 | 학습 목표 생성·조회·수정·삭제 또는 보관·재활성화 |
| F-03 | 서버 상태를 기준으로 표시하고 재접속 시 복원하는 25분 타이머 |
| F-04 | 집중 세션 시작·명시적 완료·취소·만료 |
| F-05 | 목표별 최신 완료 세션의 선택적 다음 행동 메모 |
| F-06 | 전체 누적 완료 수·마지막 완료 KST 날짜·목표별 최근 학습 맥락 |

핵심 흐름은 **가입 → 로그인 → 목표 생성/선택 → 집중 시작 → 완료 → 선택 메모 → 재방문하여 기록 확인**입니다.

주간 상세 통계, AI, 게임화, 소셜 로그인, 휴식·일시정지·가변 타이머, 계정 탈퇴는 P0 범위에 포함하지 않습니다.

### 주요 업무 규칙

- 사용자 ID는 영문·숫자·밑줄 4~20자이며 대소문자를 구분하지 않고 중복 검사합니다. 비밀번호는 공백을 임의 제거하지 않는 15~128 Unicode 코드 포인트입니다.
- 인증 세션은 유휴 7일 또는 로그인 후 절대 14일 중 먼저 도달한 때 만료됩니다. 로그인 실패 횟수에 따른 잠금·대기시간은 적용하지 않습니다.
- 사용자당 유효한 진행 세션은 최대 1개이며, 본인의 활성 목표에서만 시작할 수 있습니다.
- 시작 후 **25분 이상, 55분 미만**에 명시적으로 완료해야 합니다. 정확히 55분부터 만료되며, 완료한 세션만 누적 집계합니다.
- 목표에 세션 이력이 있으면 삭제 대신 보관합니다. 유효한 진행 세션이 연결된 목표는 보관·삭제할 수 없습니다.
- 메모는 목표별 최신 완료 세션에서만 변경할 수 있습니다. 한 줄·트리밍 후 200 코드 포인트 이하이며, 빈 값은 삭제를 뜻합니다. 보관 목표의 메모는 읽기 전용입니다.
- 최신 완료 기록에 메모가 없으면 과거 메모를 대신 표시하지 않습니다.

정확한 계약과 예외 흐름은 [API 명세서](docs/reference/Pomodoro_P0_API_명세서_v0.1.md) 및 [최신 시스템 설계](docs/reference/Pomodoro_시스템설계_통합본_v1.0.md)를 따릅니다. 과거 문서의 로그인 제한 및 ‘승인 전’ 표시는 최신 사용자 결정으로 대체되었습니다.

## 기술 구성

| 영역 | 확정 기술 |
| --- | --- |
| 프론트엔드 | Vue 3 + Vite + JavaScript |
| 백엔드 | Node.js 24 LTS + Express 5 |
| DB | SQLite + better-sqlite3 |
| 인증 | express-session + SQLite 영속 스토어, Argon2id |
| 자동화 테스트 | node:test + Supertest |
| 배포 목표 | Docker Compose, Vue 빌드 결과를 Express가 제공하는 단일 앱 컨테이너 |

의존성은 각 workspace의 `package.json`에 명시 버전으로 지정하고 루트 `package-lock.json`으로 고정합니다. 기존 Pomodoro 앱 코드를 재사용하지 않고 신규 개발합니다.

디자인은 [Figma Make](https://www.figma.com/make/ZBXjufN0a2QMPM7CE98nUg/Pomodoro)의 기본 ‘이음 오리지널’ 시안을 참고합니다. [내보낸 참고 자료](docs/design/figma-make-reference/)의 React 코드는 별도 참고 자료이며 실제 Vue 앱에 통합하지 않습니다.

## 디렉터리 구조

```text
pomodoro/
├── backend/
│   ├── src/db/               # SQLite 스키마와 초기화 모듈
│   ├── src/middleware/       # SQLite 인증 세션 스토어
│   ├── src/services/         # 목표·집중·메모·요약 서비스, 입력 검사
│   └── package.json
├── frontend/
│   └── package.json          # Vue/Vite 의존성; 화면은 구현 예정
├── docs/
│   ├── reference/            # 공식 안내문 및 승인된 명세·설계
│   ├── design/               # Figma 디자인 참고 자료
│   ├── implementation-log.md
│   └── test-results.md
├── AGENTS.md                 # 작업 및 기능별 커밋 규칙
├── package.json              # npm workspaces와 공통 명령
└── package-lock.json
```

## 로컬 환경 준비

Linux 또는 WSL Ubuntu에서 **Node.js 24.x와 npm**을 준비합니다. 현재 확인한 환경은 Node.js `24.21.0`, npm `11.19.0`입니다. 별도 SQLite 서버 설치는 필요하지 않습니다.

저장소를 내려받은 뒤, 루트 `package.json`이 있는 폴더에서 실행합니다.

```bash
cd /path/to/pomodoro
node --version
npm --version
npm ci
```

`npm ci`는 lockfile 기준 재설치 명령입니다. 현재 개발 환경에서는 `npm install`로 의존성 설치를 확인했으며, 깨끗한 환경에서의 `npm ci` 재현 검증은 아직 수행하지 않았습니다.

`better-sqlite3`와 `argon2`는 네이티브 모듈을 사용합니다. 설치 스크립트 승인 경고나 바이너리 오류가 발생하면 해당 패키지의 설치 로그와 npm 설정을 확인하세요. 사전 빌드 바이너리를 사용할 수 없어 소스 빌드가 필요한 환경에서는 Python 3, make, C/C++ 컴파일러가 필요할 수 있습니다.

### 현재 가능한 DB 초기화 확인

다음은 디스크에 데이터를 남기지 않는 메모리 DB 확인입니다. 스키마 버전 `1`과 외래 키 활성화 `1`이 출력되어야 합니다.

```bash
node --input-type=module -e 'import {openDatabase} from "./backend/src/db/index.js"; const db=openDatabase(); console.log("schema version",db.pragma("user_version",{simple:true})); console.log("foreign keys",db.pragma("foreign_keys",{simple:true})); db.close();'
```

로컬 파일 DB를 생성하려면 다음을 실행합니다. 기존 DB 파일이 있으면 열며 데이터를 초기화하거나 삭제하지 않습니다.

```bash
node --input-type=module -e 'import {openDatabase} from "./backend/src/db/index.js"; const db=openDatabase("./data/pomodoro.sqlite"); console.log("schema version",db.pragma("user_version",{simple:true})); db.close();'
```

`data/`와 SQLite 파일은 Git에서 제외합니다. 현재 스키마는 버전 1이며, 빈 DB에서 자동 생성됩니다. 시연 계정·시드 데이터 생성 스크립트는 아직 없습니다.

### 웹서비스 실행 명령 — 후속 구현 후 사용

아래 명령은 루트 `package.json`에 등록되어 있으나 **현재는 필요한 파일이 없어 웹서비스 실행 절차가 완성되지 않았습니다.** 환경변수나 포트 변경만으로 해결되는 상태가 아닙니다.

| 명령 | 용도 | 현재 미완료 항목 |
| --- | --- | --- |
| `npm run dev:api` | 개발 API 서버 | `backend/src/server.js`, 앱·라우트 |
| `npm run dev:web` | Vite 개발 서버 | `frontend/index.html`, Vue 진입점·화면·개발 프록시 |
| `npm run build` | Vue 정적 파일 빌드 | Vue 앱 및 빌드 설정 |
| `npm start` | Express로 API와 빌드 화면 제공 | 서버 및 정적 서빙 |
| `npm test` | node:test + Supertest | 자동화 테스트 파일 |
| `npm run db:init` | DB 초기화 CLI | `backend/src/db/init.js` |
| `npm run db:seed` | 시연용 데이터 생성 | `backend/src/db/seed.js` |

구현 완료 후에는 터미널 두 개에서 각각 `npm run dev:api`, `npm run dev:web`을 실행하는 개발 흐름으로 연결할 예정입니다. 접속 URL·API 포트·환경변수의 실제 이름과 기본값은 서버 및 Vite 설정을 구현하고 검증한 뒤 이 문서에 추가합니다.

### 환경변수와 비밀정보

현재 환경변수를 읽는 서버와 `.env.example`은 아직 없습니다. 인증 세션 시크릿, DB 경로, 허용 출처, HTTPS/프록시 설정을 후속 구현에서 연결합니다.

- 실제 비밀번호·시크릿·개인 키·`.env`를 커밋하지 않습니다.
- `.env.example`에는 비밀값 대신 설정 항목과 설명만 제공합니다.
- 개발용 localhost HTTP 예외와 운영 HTTPS·Secure 쿠키 설정을 명시적으로 분리합니다.

## 검증 현황

현재 수행한 검증은 도메인 서비스·세션 스토어 문법 검사 및 메모리 DB 초기화 확인입니다. 이는 API·업무 규칙 검증의 통과를 의미하지 않습니다.

```bash
node --check backend/src/services/domain.js
node --check backend/src/middleware/session-store.js
```

정상·예외·권한·중복·동시성·25분/55분 경계 자동화 테스트, Vue 빌드 및 실제 브라우저 검증은 아직 수행하지 않았습니다. 실행 명령과 결과는 [검증 기록](docs/test-results.md), 구현 결정과 알려진 문제는 [구현 기록](docs/implementation-log.md)에 남깁니다.

## Docker 및 제출 준비

Dockerfile·compose.yaml은 아직 없습니다. 최종 구성은 단일 앱 컨테이너와 SQLite 영구 볼륨이며, 컨테이너 재생성 후 데이터와 인증 상태를 검증해야 합니다. 현재 환경에서 `docker --version`은 WSL 소켓 오류로 실패했습니다.

JCloud 접속·배포 및 HTTPS 검증은 수행하지 않았으며, 별도 배포 단계에서 진행합니다. 공식 제출에는 GitHub 저장소, JCloud 주소·테스트 계정, `docs/report.pdf`, 1~3분 정상·예외 시연 영상, 제출 기준 Git SHA가 필요합니다. 제출 마감은 **2026-12-18 23:59 KST**입니다.

## 개발 기록과 커밋

기능별 구현 → 관련 검증 → 결과 기록 → 커밋 순서로 진행합니다. 부분 구현은 완료된 기능처럼 표시하지 않으며 원격 push는 별도 요청이 있을 때 수행합니다. AI 활용·검토 내역은 [구현 기록](docs/implementation-log.md)에 기록합니다.
