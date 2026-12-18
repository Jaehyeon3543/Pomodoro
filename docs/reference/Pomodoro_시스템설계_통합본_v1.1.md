# Pomodoro 학습 지원 웹 서비스 — 시스템 설계 통합본 v1.1 (구현 반영 개정)

> **작성일:** 2026-12-18
> **문서 상태:** v1.0 승인 설계를 **실제 구현(커밋 `d6c2a09`, 화면 라우팅·Docker는 `a2900cf`, 사용성 개선 UX-1~5는 `07763b4`)에 맞춰 개정**한 기준본. **2026-12-18 사용자 승인: 이후 설계 기준은 v1.1**이며, v1.0과 기능명세서·API 명세서 v0.1 원본은 수정하지 않고 최초 기록으로 보존한다(충돌 시 본 문서 §0.1 우선). **추가 개정(2026-12-18 오후):** JCloud HTTP 배포(`0d30cc4`·`e8ad5c4`, 운영 배포 완료)와 사용자가 범위에 추가한 P1(F-07·F-08, 기록 페이지·대시보드 목표 4개, DB v2; `3b24f51`~`5fe3c94`)을 반영했다(§4.4, §8.7, §9, §10, §11~§14). **추가 개정 2 (2026-12-18 저녁):** 사용자 승인으로 범위에 넣은 사용자 정보·개인설정·가변 집중 시간·휴식 타이머(DB v3~v5, API 7개; `5fe3c94`~`afca487`)와 화면 내 사용 가이드(`2c13902`)를 반영했다(§0.1, §4.5, §5.1~5.2, §7, §8.8, §9, §10.5, §11~§14). 이 확장은 P1과 함께 `2c13902`로 2026-12-18 15:47 KST에 운영 배포했다(§10.5).
> **개정 근거:** 소스코드 정독, `npm test` 43/43 통과(`d6c2a09`), 독립 QA 16/16 통과, 로컬 실서버·Chromium 확인 (`docs/report/local-verification.md`, `docs/report/test-results/`) 추가 개정 근거: `npm test` 51/51(`5fe3c94`), P1 독립 QA 4/4, P0·P1 Chromium 점검, JCloud 외부 확인(`docs/report/test-results/jcloud-http-e8ad5c4.log`). 추가 개정 2 근거: `npm test` 55/55(`afca487`·`2c13902`), 확장 독립 QA 4/4(`qa-timer-afca487.log`), P0·P1·타이머 Chromium 점검(`browser-afca487.log`, `browser-2c13902.log`), Codex 인계 `docs/timer-settings-handoff.md`.
> **상위 요구사항:** `Pomodoro_기획_문서_전체_통합본_v1.1.md`(이전 이름 `00_기획_문서_전체_통합본_v1.1.md`), `Pomodoro_기능명세서_v1.0_확정범위.md` (단, 0.1절의 최신 결정이 우선)
> **참조 문서 이름 변경 (2026-12-18, 사용자 정리):** API 명세서 파일은 `Pomodoro_P0_API_명세서1.0_v.md`(제목 "P0 API 명세서 v1.0")로 바뀌었고 내용은 기존 v0.1과 같다. 본문의 "API v0.1"은 이 문서를 가리킨다.
> **제출 마감:** 2026-12-18 23:59 KST

**표기:** 각 항목은 다음 중 하나로 상태를 구분한다.
- **[구현]** `d6c2a09` 코드에서 확인하고 자동화 테스트 또는 실행으로 검증함
- **[구현·미검증]** 코드·설정 파일은 존재하나 실행 검증 없음
- **[결정 대기]** 사용자 결정이 필요함

---

## 0. 개정 범위 및 해석 원칙

v1.0의 기술 스택·업무 규칙·API 21개 구성은 그대로 유지한다. 바뀐 것은 다음 세 가지다.
1. v1.0이 "구현 시 결정"으로 남긴 세부 사항을 실제 구현 값으로 확정했다. 대상은 DDL, 세션 저장소, CSRF 방식, 시각 표현, 폴더 구조다.
2. 구현 과정에서 사용자가 승인한 정책 변경 두 가지를 반영했다. 비밀번호 최소 길이 변경과 보관 목표 DELETE 거절이다.
3. API v0.1 문서에 없던 구현 계약을 명시했다. CSRF 헤더, 403, `HTTPS_REQUIRED`, `X-Server-Time`, `limit` 상한이 여기에 해당한다.

### 0.1 최신 결정에 따른 충돌 해결 — 반드시 적용

| 기존 문서 표현 | 최신 결정 | 본 문서의 우선 규칙 | 근거 |
|---|---|---|---|
| D-REQ-31 / FR-01-06 / API 429 `LOGIN_RATE_LIMITED`: 15분 내 로그인 10회 실패 시 제한 | 사용자: 제한을 두지 않음 (v1.0에서 확정) | **로그인 실패 횟수 제한 없음.** 429 사용 안 함 | v1.0 §0.1, auth-http "11 wrong logins" 테스트 |
| FR-01-03, v1.0 §6.2·§8.1, API v0.1 §2: 비밀번호 **15~128** 코드 포인트 | 사용자 승인 (AGENTS.md, 커밋 `1f21d4e`) | 비밀번호 **8~128** Unicode 코드 포인트. 조합 강제·트리밍·잘라내기 없음 | `services/auth.js` `credentials()`, auth-service 7/8/128/129 경계 테스트 |
| API v0.1 DELETE 오류: "404, 409 진행 중 세션" / 기능명세서 FR-02-04 "ARCHIVED 목표의 영구 삭제는 P0에서 제공하지 않는다" | 사용자 QA 수정 요청 (QA-01, 커밋 `dffb969`) | **`ARCHIVED` 목표의 DELETE는 이력 유무와 관계없이 409 `STATE_CONFLICT`.** 재활성화 후 무이력 목표만 삭제 가능 | `domain.js` `changeGoal()`, study "QA-01" 테스트 |
| v1.0 §3 Controller/Service/Repository 3계층 | 구현 결과 | **Route + Service 2계층.** SQL은 서비스 모듈 안에 둔다 (12절 ARCH-02 참조) | `backend/src/` 구조 |
| 기능명세서 F-03·v1.0 §5: 집중 **25분 고정**, 완료 구간 **[25분, 55분)** / 제외 범위 "휴식 타이머, 사용자 지정 집중 시간", P2 "가변 타이머" | 사용자 승인 (2026-12-18, `5fe3c94`~`afca487`) | 집중 시간 D = 계정 설정(1~180분, 기본 25분)을 **시작 시 세션에 저장**. 완료 구간 **[시작+D, 시작+D+30분)**, 시작+D+30분부터 만료. 유예 30분 고정, 자동 완료·일시정지 없음. 휴식 타이머(1~60분, 기본 5분)를 서버에 저장. 기본값 25분이면 최초 규칙과 같음 | `services/timer-policy.js`, `focus-lifecycle.js`, `break-*.js`, `timer-settings.test.js` |
| P1 STAT-01: 집중 시간 = 완료 수 × 25분 | 위 결정에 따른 변경 (`afca487`) | 집중 시간 = **완료 세션에 저장된 집중 시간의 합**. 휴식 제외 | `services/statistics.js`, `profile.js` |

**보안 평가(유지):** 로그인 시도 무제한과 8자 최소 비밀번호는 둘 다 대입 공격 위험을 높인다. 과제 MVP 범위에서 사용자가 선택한 것이며 권장 보안 수준은 아니다. Argon2id, 계정 존재 여부를 드러내지 않는 오류 응답, HTTPS 강제는 유지하지만 이 위험을 대체하지 못한다. 공개 운영 전에 재검토해야 하며, 보고서에 제한사항으로 적는다.

---

## 1. 설계 목표·요구사항과의 추적성

목표와 P0 범위(F-01~F-06), 제외 범위는 v1.0 §1과 같다.

| ID | 기능 | 시스템 책임 | 구현 위치 |
|---|---|---|---|
| F-01 | 회원가입·로그인·로그아웃 | 계정, Argon2id, 영속 인증 세션, CSRF, 소유권 | `services/auth.js`, `routes/auth.js`, `middleware/security.js`, `middleware/session-store.js` |
| F-02 | 학습 목표 CRUD·보관·재활성화 | ACTIVE/ARCHIVED, 이력 보존 | `services/domain.js` `goals/createGoal/updateGoal/changeGoal` |
| F-03 | 집중 타이머 UI (최초 25분 고정 → 개인설정 시간, §0.1) | 서버 시각 기준 표시, 복원 | `frontend/src/components/StudyTimer.vue`·`FocusTimer.vue`, `services/api.js`, `App.vue` |
| F-04 | 집중 세션 시작·완료·취소·만료 | 상태 전이, 서버 시간 판정, 트랜잭션 | `domain.js` `start/finish/current/sessions`, `schema.sql` |
| F-05 | 선택적 다음 행동 메모 | 0~1개, 목표별 최신 완료 세션만 변경 | `domain.js` `getNote/putNote`, `routes/study.js` |
| F-06 | 복귀·성과 요약 | 누적 완료 수, KST 최근 완료일, 목표별 맥락 | `domain.js` `summary/context` |
| 확장 (사용자 승인) | 사용자 정보·개인설정·휴식 | 계정별 설정 저장, 세션별 집중 시간 저장, 휴식 저장·복원·이어가기 | `routes/account.js`·`breaks.js`, `services/preferences.js`·`profile.js`·`break-*.js`, `UserProfileDialog.vue`, `PreferencesDialog.vue`, `BreakTimer.vue` |
| 화면 개선 | 사용 가이드 (`2c13902`) | 첫 사용 7단계·FAQ 5개 (정적 화면) | `views/GuideView.vue` |

---

## 2. 기술 스택 (실제 고정 버전)

| 계층·용도 | 기술 | 고정 버전 (`package-lock.json`) | 상태 |
|---|---|---|---|
| 프론트엔드 | Vue 3 + Vite, JavaScript | vue 3.5.47, vite 8.4.4, @vitejs/plugin-vue 6.1.1 | [구현] |
| 화면 라우팅 | Vue Router 4 (history 모드) | vue-router 4.6.5 (`a2900cf`에서 추가) | [구현] |
| 글꼴 | 자체 호스팅 (CSP `font-src 'self'`) | @fontsource/noto-sans-kr 5.3.2, @fontsource/manrope 5.3.2 | [구현] |
| 백엔드 | Node.js 24 + Express 5 | Node 24.21.0 (`engines: >=24 <25`), express 5.3.0 | [구현] |
| 보안 헤더 | helmet | 9.0.0 | [구현] |
| DB | SQLite + better-sqlite3 | 13.2.0 | [구현] |
| 인증 세션 | express-session + **자체 SQLite 스토어** | 1.19.0 | [구현] |
| 비밀번호 해시 | Argon2id | argon2 0.45.3 | [구현] |
| 자동화 테스트 | node:test + Supertest | supertest 7.3.2 | [구현] |
| 브라우저 확인 (선택) | Playwright + Chromium | playwright 1.66.0 (devDependency) | [구현] |
| 배포 | Docker + Compose, JCloud Ubuntu | node:24.21.0-bookworm-slim | [구현·미검증] |

v1.0 대비 추가된 것: helmet(SD-13 보안 헤더 구현), 자체 호스팅 글꼴(CSP 준수), Vue Router(브라우저 방문 기록 연결), Playwright(선택적 E2E 확인). 기술 스택 자체의 변경은 없다.

---

## 3. 전체 아키텍처와 책임 분리

### 3.1 구성

```text
[사용자 브라우저]
    │  Vue 3 SPA (Vue Router history 모드: /, /goals, /history, /focus)
    │  fetch('/api/...', credentials:'same-origin')
    │  변경 요청: X-CSRF-Token 헤더 + 브라우저 Origin
    ▼
[Node.js 24 / Express 5 — 단일 프로세스]
    ├─ helmet (CSP·보안 헤더), 운영 모드 HTTPS 강제
    ├─ /api: Cache-Control: no-store, X-Server-Time, JSON 16KB 제한
    ├─ express-session + SQLiteStore (auth_sessions / revoked_sessions)
    ├─ routes/auth.js   ─ 인증 4개 API
    ├─ routes/study.js  ─ 목표·세션·메모·요약 17개 API (입력 형식 검증)
    ├─ services/auth.js ─ 계정·Argon2id
    ├─ services/domain.js ─ 소유권·상태·시간·트랜잭션 + SQL
    ├─ frontend/dist 정적 파일 + SPA 폴백 (/{*path} → index.html)
    └─ 1시간 주기 만료 인증 세션 정리 (server.js)
           │ better-sqlite3 (동기, 단일 연결)
           ▼
     [SQLite 파일: WAL, foreign_keys=ON, busy_timeout=5000]
           │
           ▼
       [Docker 볼륨 app-data → /app/data]   ← [구현·미검증]
```

- **동일 출처 [구현]:** 운영에서는 Express가 빌드된 Vue와 API를 함께 제공한다. 개발 중에는 Vite 개발 서버(127.0.0.1:5173)가 `/api`를 127.0.0.1:3000으로 프록시한다(`frontend/vite.config.js`). CORS는 사용하지 않는다.
- **프로세스 수명 [구현]:** SIGINT·SIGTERM을 받으면 정리 타이머를 해제하고 서버를 닫은 뒤 DB를 닫는다(10초 후 연결 강제 종료). `requestTimeout`은 30초, `headersTimeout`은 15초다.

### 3.2 역할과 경계 (실제)

| 위치 | 담당 | 담당하지 않는 것 |
|---|---|---|
| Vue (`App.vue`, `components/`, `views/`) | 화면, 입력 사전 검사(편의용), 서버 시각 기준 타이머 표시, 실패 후 재조회 | 소유권·완료 시각·집계 판정 |
| `services/api.js` | fetch 래퍼, CSRF 토큰 보관·첨부, `X-Server-Time`으로 서버 시계 보정, 15초 타임아웃, 오류 정규화 | 자동 재시도(상태 변경 요청은 자동 반복하지 않음) |
| `middleware/security.js` | `requireAuth`(인증, 절대 14일, 쿠키 TTL), `csrfProtection`, `issueCsrf` | 업무 규칙 |
| `routes/*.js` | 허용 필드·타입·형식 검증, 경로 ID 파싱, HTTP 상태 코드·`{data}` 직렬화 | SQL, 트랜잭션 |
| `services/domain.js` | 소유권 조건 조회, 상태 전이, 시간 판정, IMMEDIATE 트랜잭션, SQL | HTTP 처리 |
| `db/schema.sql` | UNIQUE·CHECK·FK·부분 UNIQUE 인덱스로 최종 무결성 | 사용자 메시지 |

### 3.3 실제 폴더 구조

```text
pomodoro/
├── backend/
│   ├── src/
│   │   ├── app.js                 # Express 구성 (미들웨어·라우트·정적 파일·오류 처리)
│   │   ├── server.js              # 진입점, 세션 정리 주기, 종료 처리
│   │   ├── config.js              # 환경변수 검증 (fail-closed)
│   │   ├── db/{index.js, migrate.js, schema.sql, 002~005-*.sql, init.js, seed.js}
│   │   ├── middleware/{security.js, session-store.js}
│   │   ├── routes/{auth.js, study.js, history.js, statistics.js, return-feedback.js, account.js, breaks.js}
│   │   └── services/{auth.js, domain.js, errors.js, timer-policy.js, focus-lifecycle.js, session-json.js, preferences*.js, profile.js, break-*.js, P1 서비스}
│   └── tests/ (*.test.js 11개 + helpers.js, `2c13902` 기준)
├── frontend/
│   ├── src/{App.vue, main.js, router.js, styles.css}
│   ├── src/components/ (FocusTimer, GoalCard, ReturnContext, SummaryCard, AppDialog 등 10개)
│   ├── src/views/{AuthView.vue, HistoryView.vue, StatisticsView.vue, GuideView.vue}
│   ├── src/services/api.js
│   └── vite.config.js
├── scripts/{setup-env.mjs, browser-smoke.mjs, p1-browser-smoke.mjs, timer-browser-smoke.mjs, docker-smoke.mjs, http-smoke.mjs}
├── Dockerfile, compose.yaml, compose.local.yaml, .dockerignore
├── .env.example, .gitignore
└── docs/ (reference, report, design, implementation-log.md, test-results.md)
```

v1.0에서 계획했던 `controllers/`, `repositories/` 디렉터리는 만들지 않았다(12절 ARCH-02).

(위 구조는 추가 개정 2에서 실제 파일 목록에 맞게 갱신했다. 컴포넌트 수는 늘었으며 세부 목록은 저장소를 따른다.)

---

## 4. 데이터 모델·ERD 및 제약

### 4.1 ERD (실제 DDL, `backend/src/db/schema.sql`) [구현]

```mermaid
erDiagram
    users ||--o{ goals : owns
    goals ||--o{ focus_sessions : "has (goal_id,user_id) 복합 FK"
    users ||--o{ focus_sessions : "user_id"
    focus_sessions ||--o| notes : "0..1 (session_id UNIQUE)"

    users {
      INTEGER id PK
      TEXT username "NOCASE UNIQUE, 4~20"
      TEXT password_hash "Argon2id"
      INTEGER created_at "epoch ms"
    }
    goals {
      INTEGER id PK
      INTEGER user_id FK
      TEXT title "1~100"
      TEXT status "ACTIVE|ARCHIVED"
      INTEGER created_at
      INTEGER updated_at
    }
    focus_sessions {
      INTEGER id PK
      INTEGER user_id FK
      INTEGER goal_id FK
      TEXT status "IN_PROGRESS|COMPLETED|CANCELLED|EXPIRED"
      INTEGER started_at "epoch ms"
      INTEGER ended_at "NULL iff IN_PROGRESS"
    }
    notes {
      INTEGER id PK
      INTEGER session_id FK "UNIQUE"
      TEXT content "1~200"
      INTEGER created_at
      INTEGER updated_at
    }
```

인증용 테이블은 도메인 테이블과 분리되어 있고 관계가 없다.

| 테이블 | 열 | 용도 |
|---|---|---|
| `auth_sessions` | `sid` PK, `data`(JSON), `last_seen`, `absolute_expires` | express-session 영속 저장 |
| `revoked_sessions` | `sid` PK, `expires_at` | 로그아웃·만료된 세션 ID가 늦게 도착한 저장 요청으로 되살아나는 것을 막는 표식 |

**v1.0 대비 변경:**

| 항목 | v1.0 | v1.1 (구현) | 이유 |
|---|---|---|---|
| 테이블명 | `study_goals`, `next_action_notes` | `goals`, `notes` | 단순화. 의미는 동일 |
| 시각 타입 | datetime | **INTEGER (UTC epoch 밀리초)** | 25분(1,500,000ms)과 55분(3,300,000ms) 경계를 정수 비교와 CHECK 제약으로 정확히 표현하기 위함. API에서는 ISO 8601 UTC로 변환한다 |
| 메모 소유자 | 미정 | `notes`에 `user_id` 없음. 세션을 통해 소유권 판단 | 중복 소유자 필드로 인한 불일치 방지 |
| 세션 저장소 | "구현 시 결정" | 자체 `SQLiteStore` + 두 테이블 | 7일/14일 개별 검사와 폐기 세션 부활 방지를 직접 보장 |
| 스키마 버전 | 미정 | P0 `PRAGMA user_version=1`, P1 `2`, **현재 `5`** (§4.4, §4.5). 현재 버전보다 높으면 열기 거부 | 단순 버전 관리 |

### 4.2 무결성 제약 (실제) [구현]

| 목적 | 실제 DDL | 검증 |
|---|---|---|
| ID 대소문자 무시 고유성 | `username TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK(length BETWEEN 4 AND 20)` | 동시 대소문자 가입 1건, 직접 INSERT 시 UNIQUE 오류 |
| 세션이 본인 목표에만 연결 | `goals UNIQUE(id,user_id)` + `focus_sessions FOREIGN KEY(goal_id,user_id) REFERENCES goals(id,user_id)` | 타인 목표로 직접 INSERT 시 FK 오류 |
| 사용자당 진행 세션 ≤1 | `CREATE UNIQUE INDEX one_running_per_user ON focus_sessions(user_id) WHERE status='IN_PROGRESS'` | 다중 연결 경쟁 5회, 직접 INSERT |
| 종료 시각 일관성 | `CHECK((status='IN_PROGRESS' AND ended_at IS NULL) OR (status<>'IN_PROGRESS' AND ended_at IS NOT NULL AND ended_at>=started_at))` | QA-DB |
| 완료 시간창 | (v1~v3) `CHECK(status<>'COMPLETED' OR (ended_at>=started_at+1500000 AND ended_at<started_at+3300000))` → **v4부터** `ended_at>=started_at+focus_duration_seconds*1000 AND ended_at<started_at+(focus_duration_seconds+1800)*1000` (§4.5) | 25분−1ms·55분 완료 행 INSERT 거절, v4 변환 테스트 |
| 만료 시각 고정 | (v1~v3) `ended_at=started_at+3300000` → **v4부터** `ended_at=started_at+(focus_duration_seconds+1800)*1000` | QA-DB, QA-TIMER-BOUNDARY |
| 상태값 | `CHECK(status IN (...))` (goals, focus_sessions) | QA-DB |
| 세션당 메모 ≤1, 길이 | `notes.session_id UNIQUE`, `CHECK(length(content) BETWEEN 1 AND 200)` | 2회 INSERT 거절 |
| 이력 보존 | FK에 `ON DELETE` 동작 없음 → 이력 있는 목표의 물리 삭제는 DB가 거절 | 직접 DELETE 시 FK 오류 |
| 연결 설정 | `foreign_keys=ON`, `journal_mode=WAL`, `busy_timeout=5000` (연결마다) | `db/index.js` |
| 조회 인덱스 | `goal_history(goal_id, ended_at DESC, id DESC)`, `user_history(user_id, id DESC)` | — |

### 4.3 누적 성취·최신 판정 [구현]

- 완료 수는 `COUNT(*) WHERE user_id=? AND status='COMPLETED'`로 집계한다. 별도 카운터는 없다.
- **최신 완료 세션 판정 기준(v1.0의 "후보" → 확정):** `status='COMPLETED'`인 세션을 `ORDER BY ended_at DESC, id DESC` 정렬해 첫 행을 고른다.
- KST 최근 완료일은 `new Date(ended_at + 9시간).toISOString().slice(0,10)`으로 계산한다.

### 4.4 DB v2 — P1 복귀 피드백 [구현, `c716cbb`]

`backend/src/db/002-return-feedback.sql`:

```sql
CREATE TABLE return_feedback (
 session_id INTEGER PRIMARY KEY REFERENCES focus_sessions(id),   -- 완료 1건당 안내 최대 1건
 user_id INTEGER NOT NULL REFERENCES users(id),
 gap_days INTEGER NOT NULL CHECK(gap_days >= 3),
 created_at INTEGER NOT NULL,
 acknowledged_at INTEGER                                          -- 확인 전 NULL
);
CREATE INDEX pending_feedback ON return_feedback(user_id, acknowledged_at, session_id);
CREATE INDEX completed_user_time ON focus_sessions(user_id, ended_at DESC, id DESC) WHERE status='COMPLETED';
PRAGMA user_version=2;
```

- (P1 시점) `openDatabase()`가 시작 시 `user_version`을 읽어 v0 → `schema.sql` + `002`, v1 → `002`만 `BEGIN IMMEDIATE` 트랜잭션으로 적용하고, v3 이상이면 시작을 거부했다. **현재는 §4.5의 `migrate.js`가 v5까지 적용한다.**
- 기존 행은 지우지 않고, 과거 완료에 대한 안내를 소급 생성하지 않는다. 테스트용 v1 파일 DB에서 사용자·인증 세션 보존을 확인했다(`p1.test.js`).
- **역방향 호환 없음:** P0 앱(`user_version>1` 거부)은 v2 DB로 시작하지 못한다. 운영 반영 전 백업이 필수이고, 코드만 되돌리는 롤백은 불가능하다(§10.4).

### 4.5 DB v3~v5 — 개인설정·가변 집중 시간·휴식 [구현, `f8a5289`·`27f9b27`·`d132c25`·`7f568ce`]

| 버전 | 파일 | 변경 |
|---|---|---|
| v3 | `003-preferences.sql` | `user_preferences(user_id PK·FK, focus_minutes 1~180 기본 25, break_minutes 1~60 기본 5, alarm_enabled 0/1 기본 1, alarm_volume 0~100 기본 60, updated_at)`. 행이 없으면 기본값으로 응답 |
| v4 | `004-variable-focus.sql` | `focus_sessions`를 **새 테이블 생성 → 복사 → 교체**로 재구성. `focus_duration_seconds INTEGER NOT NULL DEFAULT 1500 CHECK(60~10800, 60의 배수)` 추가, 기존 행은 1500. 완료·만료 CHECK를 D 기준으로 교체(§4.2). 인덱스 `one_running_per_user`·`goal_history`·`user_history`·`completed_user_time` 재생성. 트리거 `immutable_focus_duration`(집중 시간 UPDATE 금지) |
| v5 | `005-breaks.sql` | `break_sessions` (아래) |

```sql
CREATE TABLE break_sessions (
 id INTEGER PRIMARY KEY,
 user_id INTEGER NOT NULL REFERENCES users(id),
 source_session_id INTEGER NOT NULL UNIQUE,                 -- 완료 1건당 휴식 최대 1건
 status TEXT NOT NULL CHECK(status IN ('RUNNING','DISMISSED','CONTINUED')),
 started_at INTEGER NOT NULL,
 duration_seconds INTEGER NOT NULL CHECK(duration_seconds BETWEEN 60 AND 3600 AND duration_seconds%60=0),
 next_session_id INTEGER UNIQUE,
 FOREIGN KEY(source_session_id,user_id) REFERENCES focus_sessions(id,user_id),
 FOREIGN KEY(next_session_id,user_id) REFERENCES focus_sessions(id,user_id),
 CHECK((status='CONTINUED' AND next_session_id IS NOT NULL) OR (status<>'CONTINUED' AND next_session_id IS NULL))
);
CREATE UNIQUE INDEX one_pending_break ON break_sessions(user_id) WHERE status='RUNNING';  -- 사용자당 진행 휴식 ≤1
```

**변환기 (`db/migrate.js`).** 스크립트 목록 `schema.sql, 002, 003, 004, 005`의 길이가 `SCHEMA_VERSION`(=5)이다. `foreign_keys=OFF` → 하나의 `BEGIN IMMEDIATE` 트랜잭션에서 현재 `user_version` 다음 스크립트부터 실행 → `foreign_key_check`가 비어 있지 않으면 오류(롤백) → 커밋 → `foreign_keys=ON`. 현재 버전보다 높은 DB는 거부한다. v4의 테이블 재구성 때문에 FK 검사를 트랜잭션 밖에서 껐다 켜는 SQLite 권장 절차를 따른다.

- v2 테스트 DB → v5 변환 후 세션 ID·메모·복귀 안내·진행 중 세션·인증 세션 보존, 모든 기존 세션 1500초, 집중 시간 없는 INSERT·집중 시간 UPDATE 거절, 재열기 정상(`timer-migration.test.js`). v1 → v5는 `p1.test.js`가 확인한다.
- **역방향 호환 없음:** 이전 이미지는 v5 DB를 열지 못한다. 운영 DB(현재 v1)는 배포 시 v1→v5로 한 번에 바뀌므로, 배포 전 일관된 백업과 이전 이미지가 모두 있어야 롤백할 수 있다(§10.5). 변환 중 다른 앱 프로세스를 붙이지 않는다.

---

## 5. F-04 세션 상태 전이와 시간 판정 [구현]

상태 정의, 경계 규칙, 전이표는 v1.0 §5와 같다. 구현에서 확정된 세부 사항은 다음과 같다.

> **추가 개정 2 (§0.1).** 아래 그림과 표의 25분·55분(1500000·3300000ms)은 최초 규칙이며, 현재 구현에서는 세션에 저장된 D와 D+30분으로 읽는다(§5.1). 기본 D=25분이면 같다.

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS: POST /focus-sessions (본인 ACTIVE 목표, 유효 진행 세션 없음)
    IN_PROGRESS --> IN_PROGRESS: complete, t < T0+25분 → 409 TOO_EARLY
    IN_PROGRESS --> COMPLETED: complete, T0+25분 ≤ t < T0+55분
    IN_PROGRESS --> CANCELLED: cancel, t < T0+55분
    IN_PROGRESS --> EXPIRED: t ≥ T0+55분 이후의 start / complete / cancel / archive / delete (ended_at = T0+55분)
    COMPLETED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
```

| 항목 | 확정 구현 |
|---|---|
| 시간 기준 | 서버 `now()`. 앱 생성 시 주입할 수 있으며 테스트에서만 시계를 바꾼다. 제품 API에는 시간 조작 수단이 없다 |
| 완료 판정 | `t < started_at+1500000` → 409 `TOO_EARLY`, `t ≥ started_at+3300000` → 만료 처리 후 409 `SESSION_EXPIRED`, 그 사이 → `COMPLETED`, `ended_at=t` |
| 취소 판정 | 55분 미만이면 `CANCELLED`, 55분 이상(정각 포함)이면 만료 처리 후 409 `SESSION_EXPIRED` |
| 종료 상태 재요청 | 저장 상태가 `EXPIRED`이면 409 `SESSION_EXPIRED`, `COMPLETED`·`CANCELLED`이면 409 `STATE_CONFLICT` |
| 만료 저장 시점 (SD-11) | 상태를 바꾸는 요청(시작, 완료·취소, 목표 보관·삭제)의 트랜잭션 안에서 `UPDATE ... SET status='EXPIRED', ended_at=started_at+3300000`. 완료·취소가 만료로 거절되어도 만료 저장은 커밋된다(오류 객체를 트랜잭션 밖에서 던짐) |
| GET의 실효 상태 | `current`는 55분 지난 세션을 `null`로 반환한다. 세션 상세·목록은 `status:"EXPIRED"`, `endedAt=T0+55분`으로 계산해 반환하며 DB는 바꾸지 않는다 |
| 응답 객체 | `id, goalId, status, startedAt, focusDurationSeconds, completionOpensAt, expiresAt, endedAt` (ISO 8601 UTC). `focusDurationSeconds`는 세션 저장값(기존 세션 1500) |

### 5.1 가변 집중 시간 [구현, `afca487`]

| 항목 | 구현 |
|---|---|
| 정책 모듈 | `services/timer-policy.js`: `COMPLETION_GRACE_MS = 30분`, `focusMilliseconds(s) = focus_duration_seconds×1000`, `expiresAt(s) = started_at + D + 30분` |
| 시작 | `focus-lifecycle.js` `createFocus`(호출자의 IMMEDIATE 트랜잭션 안): 목표 소유·ACTIVE → `expireFocus` → 진행 세션 409 `ACTIVE_SESSION_EXISTS` → **진행 휴식 있으면 409 `STATE_CONFLICT`** → 그 시점 `preferences.focusMinutes×60`을 `focus_duration_seconds`로 INSERT. 클라이언트는 시간을 보내지 않음 |
| 완료 | `t < started_at+D` → 409 `TOO_EARLY`("설정한 집중 시간이 지난 뒤…"), `t ≥ expiresAt` → 만료 저장 후 409 `SESSION_EXPIRED`, 그 사이 `COMPLETED` |
| 만료 저장 | `expireFocus`: `ended_at = started_at+(focus_duration_seconds+1800)*1000` (세션별 계산), SD-11 유지 |
| 설정 변경 | 진행 중인 집중·휴식에 영향 없음, 다음 타이머부터 적용 |
| 검증 | 1분: 59,999ms 409 / 60,000ms 200, 31분 GET은 `EXPIRED`이나 DB는 `IN_PROGRESS`, 취소 409 `SESSION_EXPIRED`(`timer-settings.test.js`). 40분: 40m−1ms 409, 40m 200, 70m−1ms 진행, 70m 만료(독립 QA) |

### 5.2 휴식 상태 전이 [구현, `afca487`]

```mermaid
stateDiagram-v2
    [*] --> RUNNING: POST /focus-sessions/:id/break (본인 최신 COMPLETED, 진행 집중·휴식 없음)
    RUNNING --> READY: t ≥ started_at + duration (조회 시 계산, 저장 안 함)
    RUNNING --> RUNNING: continue, t < 종료 → 409 TOO_EARLY
    RUNNING --> DISMISSED: stop (휴식 중에도 가능)
    READY --> DISMISSED: stop
    READY --> CONTINUED: continue → 같은 목표로 새 IN_PROGRESS, next_session_id 저장
    DISMISSED --> [*]
    CONTINUED --> [*]
```

| 항목 | 구현 |
|---|---|
| 시작 (`break-start.js`) | IMMEDIATE 트랜잭션: 본인 세션(없으면 404) → 같은 세션의 휴식이 있으면 그대로 반환(멱등) → `COMPLETED`이고 본인의 최신 완료인지(아니면 409) → 만료 정리 → 진행 집중·휴식 있으면 409 → 설정 `breakMinutes`로 INSERT |
| 이어가기 (`break-decision.js`) | IMMEDIATE 트랜잭션: 소유 휴식(`b.id=? AND b.user_id=?`, 아니면 404) → `CONTINUED`면 기존 다음 세션 반환(멱등) → `RUNNING` 아니면 409 → 종료 전이면 409 `TOO_EARLY` → `DISMISSED`로 바꿔 진행 휴식 자리 해제 → `createFocus`(같은 목표, **그 시점 설정**) → `CONTINUED`+`next_session_id`. 목표 보관 등으로 실패하면 전부 롤백되어 `RUNNING` 유지 |
| 종료 | `CONTINUED`면 409, 아니면 `DISMISSED` |
| 집계 | 휴식은 완료 수·통계·사용자 정보 집중 시간에 포함하지 않음 |
| 화면 재시도 신호 | 완료 직후 `localStorage` `pomodoro.pendingBreak.<userId>`에 완료 세션 ID를 기록하고, 메모 저장·생략 후 휴식 시작에 성공하면 지움. 실패·새로고침 시 "휴식 시작" 재시도를 안내. 상태의 기준은 서버 `GET /breaks/current` |

---

## 6. 인증·인가·보안 설계

### 6.1 인증 — SD-08 구현 [구현]

| 항목 | 구현 |
|---|---|
| 세션 미들웨어 | `express-session`, `/api` 경로에만 적용. `resave:false`, `saveUninitialized:false`, `rolling:true` |
| 쿠키 | 개발 `pomodoro.sid`, 운영 `__Host-pomodoro.sid`. `HttpOnly`, `SameSite=Lax`, `Path=/`, 운영에서는 `Secure`. 쿠키에는 서명된 세션 ID만 저장 |
| 유휴 7일 | 스토어에서 `last_seen + 7일 ≤ now`이면 만료(정확히 7일째 포함) |
| 절대 14일 | 로그인 시 `loginAt` 저장. `requireAuth`와 스토어가 각각 `loginAt + 14일` 경과를 검사하며 활동해도 연장되지 않음. 쿠키 maxAge는 `min(7일, 절대 만료까지 남은 시간)` |
| 로그인 | 입력 검증 → Argon2id 검증 → **`session.regenerate`**(세션 고정 방지) → CSRF 토큰 새로 발급 → 저장 실패 시 세션을 폐기하고 오류 반환(성공 응답 금지) |
| 가입 | API는 계정만 생성하고 세션을 만들지 않는다(계약 유지). **화면은 가입 성공 직후 같은 자격 증명으로 `POST /auth/login`을 이어 호출**하여 바로 로그인한다(UX-5, `07763b4`). 이 로그인만 실패하면 가입 완료 안내와 로그인 폼을 보여 준다 |
| 로그아웃 | 세션 삭제와 `revoked_sessions` 기록을 한 트랜잭션으로 처리하고 쿠키를 지운다. 이후 같은 쿠키는 401 |
| 늦은 쓰기 방지 | `set`·`touch`는 폐기 표식이나 만료 상태를 확인하고, 해당하면 세션을 되살리지 않는다 |
| **만료 행 정리 (QA-02 반영)** | `SQLiteStore.pruneExpired()`: 만료된 `auth_sessions`를 삭제하고 그 ID를 `revoked_sessions`에 기록한다. 기한이 지난 폐기 표식도 삭제한다. 서버 시작 시 1회, 이후 1시간마다 실행한다. 실패해도 `SESSION_CLEANUP_FAILED`만 기록하고 서비스는 계속 동작한다 |
| 재시작 후 유지 | 같은 DB와 같은 `SESSION_SECRET`이면 기존 쿠키가 유효하다(로컬 실서버 확인) |
| 만료 안내 (UX-5) | 화면이 로그인·`/auth/me` 성공 시 localStorage `pomodoro.signedIn`을 남기고 직접 로그아웃·사용 중 401 시 지운다. 앱을 열 때 `/auth/me`가 401인데 표시가 남아 있으면 "로그인 유지 시간이 지나 로그아웃되었어요…"를 안내한다. 안내용 표시일 뿐 인증 판단에는 쓰지 않는다 |

**남은 위험:** 로그인 전 CSRF 토큰을 발급하려고 쿠키 없는 `GET /api/auth/me`마다 세션 행이 생긴다. 정리 작업으로 최대 7일(+정리 주기 1시간) 안에 삭제되지만, 그 기간 안의 행 수 상한은 없다. 과제 MVP의 제한사항으로 기록한다.

### 6.2 비밀번호 — SD-09 [구현]

- Argon2id, `memoryCost=19456 KiB, timeCost=2, parallelism=1`, 라이브러리가 개별 salt를 생성한다.
- **길이 8~128 Unicode 코드 포인트**(0.1절). 잘못된 surrogate 문자열은 거절한다. 조합 강제·트리밍·잘라내기는 없고, 가입 시 `passwordConfirm`이 정확히 같아야 한다.
- 존재하지 않는 계정도 더미 해시로 한 번 검증해 응답 시간 차이를 줄이고, 오류는 같은 `INVALID_CREDENTIALS`로 응답한다.

### 6.3 로그인 실패 횟수 정책

v1.0과 동일하게 **제한 없음**. 11회 연속 실패 후에도 정상 로그인이 즉시 된다(테스트).

### 6.4 인가(소유권) [구현]

- 모든 목표·세션 조회는 `WHERE id=? AND user_id=?`이며, 사용자 ID는 세션에서만 가져온다. 본문에 `userId`가 있으면 허용되지 않은 필드로 400을 반환한다.
- 결과가 없으면 존재 여부와 관계없이 404 `NOT_FOUND`를 반환한다. 메모·맥락은 세션·목표의 소유권 확인을 거친다.
- 목록·요약은 `user_id` 조건으로 본인 데이터만 반환한다.
- DB의 복합 FK가 타인 목표에 세션이 연결되는 것을 막는다.
- **검증:** 사용자 A가 B의 목표·세션·메모에 보낸 14개 조회·변경 요청이 모두 404였고 DB는 바뀌지 않았다.

### 6.5 웹 보안 — SD-13 구현

| 항목 | 구현 | 상태 |
|---|---|---|
| HTTPS | 운영 모드에서 `req.secure`가 아니면 **400 `HTTPS_REQUIRED`**. `X-Forwarded-Proto`는 `TRUST_PROXY`(loopback 또는 단일 IP)에서 온 경우에만 신뢰. HSTS와 `upgrade-insecure-requests` 적용 | 코드 [구현], 실제 TLS [구현·미검증] |
| CSRF | **세션 동기화 토큰.** 32바이트 hex 토큰을 세션에 저장하고 `GET /api/auth/me`(401 응답 포함)와 로그인 응답의 `X-CSRF-Token` 헤더로 전달한다. 모든 변경 요청은 ① `Origin`이 `APP_ORIGINS`와 정확히 일치하고 ② `X-CSRF-Token`이 세션 토큰과 일치(상수 시간 비교)해야 하며 ③ `Sec-Fetch-Site: cross-site`이면 거절된다. 실패 시 **403 `CSRF_INVALID`** | [구현] |
| XSS | Vue 텍스트 보간만 사용(`v-html` 없음). CSP: `default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'`. Vite 인라인 자산 비활성화 | [구현] (스크립트 포함 메모·제목 브라우저 확인) |
| SQL 주입 | 모든 쿼리는 prepared statement와 `?` 바인딩 | [구현] |
| 입력 | 허용 필드 외 거절, JSON 16KB 제한, 잘못된 JSON 400 | [구현] |
| 캐시 | `/api` 응답 `Cache-Control: no-store` | [구현] |
| 오류·로그 | 500 응답은 일반 메시지만. 로그에 요청 본문·SQL·비밀값 미기록 | [구현] |
| 설정 | `config.js`가 시작 시 검증하고 실패하면 기동하지 않음: `SESSION_SECRET` 32바이트 이상, 개발 모드는 루프백에만 바인딩하고 localhost Origin만 허용, 운영 모드는 HTTPS Origin 필수, 운영에서 `DEV_CONTAINER_HTTP` 금지 | [구현] |
| 비밀정보 | `.env`, DB, 키는 `.gitignore`·`.dockerignore`에 포함하고, `.env.example`에는 항목 이름만 둠 | [구현] |

---

## 7. 트랜잭션·동시성 설계 [구현]

모든 상태 변경은 `db.transaction(fn).immediate()`(`BEGIN IMMEDIATE`)로 감싼다. 운영 서버는 단일 Node 프로세스와 단일 동기 DB 연결로 동작하므로 요청이 DB 작업 단위로 직렬화된다. 별도 연결 두 개를 동시에 실행하는 조건에서도 IMMEDIATE 잠금, `busy_timeout`, 4.2절 제약으로 정합성이 유지됨을 확인했다(QA-RACE 5회).

| 작업 | 트랜잭션 내 순서 | 실패 시 |
|---|---|---|
| 시작 (7.1) | 목표 소유·ACTIVE 확인 → 본인 만료 세션 `EXPIRED` 저장 → 유효 진행 세션이 있으면 409 `ACTIVE_SESSION_EXISTS` → INSERT | 전체 롤백(INSERT 실패 시 만료 정리도 되돌려짐 — 테스트) |
| 완료·취소 (7.2) | 소유 세션 조회 → 상태·시간 판정 → `UPDATE ... WHERE id=? AND status='IN_PROGRESS'` | 동시 완료 2건 중 1건만 성공 |
| 보관·삭제 (7.3) | 목표 소유 확인 → **ACTIVE 확인(보관·삭제 모두, QA-01)** → 만료 정리 → 진행 세션 있으면 409 → 이력 없으면 DELETE(삭제 요청일 때) / 있으면 ARCHIVED | 보관 vs 시작 경쟁에서 항상 한쪽만 성공, ARCHIVED 목표에 진행 세션 0 |
| 재활성화 | ARCHIVED 확인 → ACTIVE | — |
| 메모 (7.4, SD-12) | 소유 세션 → 목표 ACTIVE → `COMPLETED`이면서 목표별 최신인지 확인 → UPSERT 또는 DELETE | 메모 실패가 완료 상태에 영향 없음(별도 트랜잭션) |
| 휴식 시작 (확장) | §5.2 순서 | 동시 요청은 `source_session_id UNIQUE`·`one_pending_break`가 차단 |
| 휴식 이어가기 (확장) | 휴식 `DISMISSED` → `createFocus` → `CONTINUED` (한 트랜잭션) | 동시 2건 모두 200·같은 세션, `IN_PROGRESS` 1개. 실패 시 전체 롤백 (독립 QA-TIMER-RACE) |
| 개인설정 저장 (확장) | 검증 후 `INSERT … ON CONFLICT(user_id) DO UPDATE` (단일 문) | — |

---

## 8. P0 API 계약 — 총 21개 (구현 기준)

### 8.1 공통 계약 [구현]

| 항목 | 내용 |
|---|---|
| 기본 경로·형식 | `/api`, JSON UTF-8. 성공 `{ "data": ... }`(204 제외), 실패 `{ "error": { "code", "message" } }` |
| 인증 | 세션 쿠키. 보호 API는 미인증 시 401 `UNAUTHENTICATED` |
| CSRF | 모든 POST/PATCH/PUT/DELETE에 `X-CSRF-Token` 요청 헤더 + 허용 `Origin`. 토큰은 `GET /api/auth/me`·로그인 응답의 `X-CSRF-Token` 헤더로 받는다 |
| 응답 헤더 | `X-Server-Time`(서버 현재 시각, ISO 8601), `Cache-Control: no-store` |
| 시간 | ISO 8601 UTC. 화면에서는 `Asia/Seoul`로 표시 |
| 입력 | 정의된 필드만 허용(추가·누락 400). 경로 ID는 양의 정수 문자열이어야 하며 아니면 **400** |
| 404 | 없거나 타인 소유인 리소스, 정의되지 않은 `/api` 경로 |

| HTTP | `error.code` | 발생 조건 |
|---|---|---|
| 400 | `VALIDATION_ERROR` | 형식·길이·필드·JSON 오류, 경로 ID 형식 오류 |
| 400 | `HTTPS_REQUIRED` | 운영 모드에서 HTTPS가 아닌 요청 |
| 401 | `UNAUTHENTICATED` / `INVALID_CREDENTIALS` | 미인증·세션 만료 / 로그인 실패 |
| 403 | `CSRF_INVALID` | Origin·토큰 불일치, cross-site 요청 |
| 404 | `NOT_FOUND` | 위 참조 |
| 409 | `USERNAME_TAKEN`, `STATE_CONFLICT`, `ACTIVE_SESSION_EXISTS`, `TOO_EARLY`, `SESSION_EXPIRED` | 중복, 상태·시간 충돌 |
| 500 | `INTERNAL_ERROR` | 예기치 않은 오류(내부 정보 비노출) |
| ~~429~~ | ~~`LOGIN_RATE_LIMITED`~~ | **사용하지 않음** |

### 8.2 F-01 인증 — 4개 (`routes/auth.js`)

| 메서드·경로 | 인증 | CSRF | 요청 | 성공 | 주요 오류 |
|---|---|---|---|---|---|
| `POST /api/auth/register` | 불필요 | 필요 | `{username, password, passwordConfirm}` | 201 `{id, username}` (로그인되지 않음. 화면이 이어서 login 호출 — §6.1) | 400, 403, 409 `USERNAME_TAKEN` |
| `POST /api/auth/login` | 불필요 | 필요 | `{username, password}` | 200 `{user:{id, username}}` + 새 세션 쿠키 + 새 `X-CSRF-Token` | 400, 401 `INVALID_CREDENTIALS`, 403 |
| `POST /api/auth/logout` | 필요 | 필요 | 본문 없음(있으면 400) | 204 + 쿠키 삭제 | 401, 403 |
| `GET /api/auth/me` | 필요 | — | — | 200 `{id, username}` | 401 (이 경우에도 `X-CSRF-Token` 발급) |

### 8.3 F-02 학습 목표 — 7개

| 메서드·경로 | 요청 | 성공 | 주요 오류 |
|---|---|---|---|
| `GET /api/goals?status=ACTIVE\|ARCHIVED` | `status` 선택 | 200 목표 배열(`id` 내림차순) | 400 |
| `POST /api/goals` | `{title}` (트리밍 후 1~100자, 중복 허용) | 201 `{id, title, status:"ACTIVE"}` | 400 |
| `GET /api/goals/:goalId` | — | 200 목표 | 400, 404 |
| `PATCH /api/goals/:goalId` | `{title}` | 200 변경된 목표 | 400, 404, 409 보관 목표 |
| `DELETE /api/goals/:goalId` | 본문 없음 | 200 `{result:"DELETED"}` (이력 없음) 또는 `{result:"ARCHIVED", goal:{id, status}}` (이력 있음) | 404, **409 진행 중 세션 또는 이미 ARCHIVED** |
| `POST /api/goals/:goalId/archive` | 본문 없음 | 200 `{id, status:"ARCHIVED"}` | 404, 409 진행 중 세션 또는 이미 ARCHIVED |
| `POST /api/goals/:goalId/reactivate` | 본문 없음 | 200 `{id, status:"ACTIVE"}` | 404, 409 이미 ACTIVE |

"이력"은 상태와 관계없이 그 목표에 연결된 세션이 하나라도 있는 경우를 말한다(취소·만료 포함).

### 8.4 F-03·04 집중 세션 — 6개

| 메서드·경로 | 요청 | 성공 | 주요 오류 |
|---|---|---|---|
| `POST /api/focus-sessions` | `{goalId}` (**JSON 숫자만**) | 201 세션 | 400, 404, 409 `ACTIVE_SESSION_EXISTS` / 보관 목표 `STATE_CONFLICT` |
| `GET /api/focus-sessions/current` | — | 200 `{session: 세션 또는 null}` | 401 |
| `GET /api/focus-sessions?goalId=&limit=` | `limit` 기본 20, **최대 1000** | 200 본인 세션 배열(`id` 내림차순, 실효 상태) | 400, 404 타인 목표 |
| `GET /api/focus-sessions/:sessionId` | — | 200 세션(실효 상태) | 400, 404 |
| `POST /api/focus-sessions/:sessionId/complete` | 본문 없음 | 200 COMPLETED 세션 | 404, 409 `TOO_EARLY`·`SESSION_EXPIRED`·`STATE_CONFLICT` |
| `POST /api/focus-sessions/:sessionId/cancel` | 본문 없음 | 200 CANCELLED 세션 | 404, 409 `SESSION_EXPIRED`·`STATE_CONFLICT` |

### 8.5 F-05 메모 — 2개

| 메서드·경로 | 요청 | 성공 | 주요 오류 |
|---|---|---|---|
| `GET /api/focus-sessions/:sessionId/note` | — | 200 `{note: {content} 또는 null}` | 404 |
| `PUT /api/focus-sessions/:sessionId/note` | `{content}` 문자열. 줄바꿈(`\r \n U+0085 U+2028 U+2029`)·NUL 거절, 트리밍 후 ≤200 코드 포인트, 빈 값이면 삭제 | 200 `{note: {content} 또는 null}` | 400, 404, 409 미완료·최신 아님·보관 목표 |

### 8.6 F-06 복귀·요약 — 2개

| 메서드·경로 | 성공 |
|---|---|
| `GET /api/summary` | 200 `{completedSessionCount, lastCompletedAt, lastCompletedDateKst}` (기록 없으면 0, null, null) |
| `GET /api/goals/:goalId/context` | 200 `{goal, latestCompletedSession: {id, completedAt, note} 또는 null}`. ARCHIVED 목표도 조회 가능. 최신 세션에 메모가 없으면 `note:null`(이전 메모로 대체하지 않음) |


### 8.7 P1 API — 4개 (구현 기준, `5fe3c94`)

P0 21개의 경로·응답은 바꾸지 않았다(`GET /api/focus-sessions`는 배열 응답 유지). 모두 기존 인증 세션과 `{data}`/`{error}` 형식을 쓴다. 조회 3개는 DB를 바꾸지 않는다(SD-11 유지).

| 메서드·경로 | 입력 | 성공 | 오류 |
|---|---|---|---|
| `GET /api/history` | 선택 `page`(양의 정수, 기본 1), `sort`(`newest`·`oldest`), `status`(4개 상태), `goalId`. 그 외 쿼리는 400 | 200 `{items:[{id, goalId, status, startedAt, endedAt, note}], page, pageSize:10, total, totalPages}`. 정렬은 `started_at`, 동률 `id`. 상태는 실효 상태(시간상 만료된 `IN_PROGRESS`는 `EXPIRED`). 마지막을 넘는 `page`는 마지막 페이지로 보정 | 400, 401, 404(타인·없는 `goalId`) |
| `GET /api/statistics` | 선택 `from`, `to`(`YYYY-MM-DD`, 실제 날짜, `from ≤ to`, 양끝 포함 최대 366일). 기본은 오늘까지 28일 | 200 `{timezone:'Asia/Seoul', today, from, to, days:[{date, completedSessionCount, focusMinutes}], period:{completedSessionCount, focusMinutes, activeDays}, currentWeek:{from, to, ...같은 필드}}`. `COMPLETED`만, KST 완료 날짜 기준, 보관 목표 포함, 0건 날짜 포함, `focusMinutes = 완료 수 × 25`. `currentWeek`는 서버 현재 시각의 월~일 | 400, 401 |
| `GET /api/return-feedback` | — | 200 `{feedback:null}` 또는 `{feedback:{sessionId, gapDays, goalTitle, completedAt, message}}` (확인하지 않은 최신 1건) | 401 |
| `POST /api/return-feedback/:sessionId/acknowledge` | 본문 없음(필드가 있으면 400), Origin·CSRF | 200 `{acknowledged:true}`. 반복 요청도 200, 처음 확인 시각 유지 | 400, 401, 403, 404(타인·없는 안내) |

**복귀 안내 생성 규칙 [구현]:** `finish`(완료)가 상태를 `COMPLETED`로 바꾼 뒤 같은 `BEGIN IMMEDIATE` 트랜잭션에서 `recordReturnFeedback`을 호출한다. 이번 세션을 제외한 최신 `COMPLETED`(`ended_at DESC, id DESC`)가 없으면(첫 완료) 생성하지 않는다. 있으면 두 완료 시각의 **KST 날짜 차이**가 3 이상일 때 INSERT한다. INSERT가 실패하면 완료도 롤백된다(독립 QA로 확인). 취소·만료는 호출하지 않는다. 포인트·배지·연속 출석·벌점은 없다.

### 8.8 확장 API — 7개 (구현 기준, `afca487`)

P0·P1 25개의 경로는 바꾸지 않았다. 다만 세션 응답의 `completionOpensAt`·`expiresAt`이 세션의 D를 따르고 `focusDurationSeconds`가 세션 값이 되며, `TOO_EARLY` 메시지와 복귀 안내 문구("다시 이어온 집중, 잘 마쳤어요…")가 바뀌었다. 변경 요청은 모두 Origin·CSRF를 요구한다. **현재 API는 총 32개다.**

| 메서드·경로 | 입력 | 성공 | 오류 |
|---|---|---|---|
| `GET /api/account/profile` | — | 200 `{id, username, createdAt, completedSessionCount, focusMinutes, lastCompletedAt}` (`focusMinutes` = 완료 세션 저장 시간 합/60) | 401 |
| `GET /api/account/preferences` | — | 200 `{focusMinutes, breakMinutes, alarmEnabled, alarmVolume}` (저장 전이면 25·5·true·60) | 401 |
| `PUT /api/account/preferences` | 네 필드 모두 필수·그 외 필드 금지. 정수 1~180 / 1~60, boolean, 정수 0~100 | 200 저장된 설정 | 400 `VALIDATION_ERROR`, 401, 403 |
| `GET /api/breaks/current` | — | 200 `{break: {id, sourceSessionId, goalId, goalTitle, status(RUNNING·READY), startedAt, durationSeconds, endsAt, nextSessionId} 또는 null}` | 401 |
| `POST /api/focus-sessions/:sessionId/break` | 빈 본문 | 200 휴식 (같은 세션 재요청 시 기존 휴식) | 400, 401, 403, 404, 409 |
| `POST /api/breaks/:breakId/continue` | 빈 본문 | 200 `{break, session}` (반복 시 같은 `session`) | 400, 401, 403, 404, 409 `TOO_EARLY`·`STATE_CONFLICT` |
| `POST /api/breaks/:breakId/stop` | 빈 본문 | 200 `{break, session:null}` | 400, 401, 403, 404, 409 |

**인가:** 경로 ID는 모두 `user_id` 조건으로 조회하고 타인·없는 리소스는 404. 사용자 정보·설정은 세션의 사용자만 사용한다. 독립 QA에서 타인 요청 404와 5개 테이블 전후 동일을 확인했다(저장소 테스트에는 없음).

---

## 9. 화면·사용자 흐름 (실제 Vue 구현) [구현]

### 9.1 화면 구성

`frontend/src/router.js`의 Vue Router(history 모드)가 경로로 화면을 고른다: `/`(대시보드), `/goals?status=ARCHIVED`(목표 탭), `/history?goalId=&status=&sort=&page=`(기록 필터·페이지, P1), `/statistics?month=YYYY-MM`(학습 통계, P1), `/guide`(사용 가이드, `2c13902`), `/focus`. 알 수 없는 경로는 `/`로 보낸다. 목표·세션 같은 공유 상태는 `App.vue`에 두므로 화면을 이동해도 진행 중인 세션이 초기화되지 않는다. 뒤로가기·앞으로가기·새로고침·직접 접속이 동작하고, 서버의 SPA 폴백(`/{*path}`)이 깊은 경로에 `index.html`을 제공한다. 미로그인 상태로 직접 접속하면 인증 화면을 보여 주고 로그인 후 요청한 경로를 유지한다. 화면에 표시되는 서비스 이름은 "이음"이다.

| 화면/영역 | 구현 요소 | 기능 |
|---|---|---|
| 로그인·회원가입 | `views/AuthView.vue` | 형식 사전 검사(ID 정규식, 비밀번호 8~128, 확인 일치), 서버 오류 표시. 가입 성공 시 자동 로그인 후 첫 목표 추가 안내, 로그인 만료 시 안내(UX-5) |
| 대시보드 (`home`) | 목표 목록(`GoalCard` 축약형), `FocusTimer`, `ReturnContext`, `SummaryCard` | 목표 선택, 집중 시작·완료·취소, 선택한 목표의 최근 완료·메모, 누적 완료 수·KST 최근 완료일. **선택이 없을 때(첫 로드·재로그인) 최근 완료 시각이 가장 늦은 ACTIVE 목표를 기본 선택**하고 완료 이력이 없으면 첫 ACTIVE 목표(UX-1). 선택 목표에 완료가 없으면 "이 목표는 아직 완료한 집중이 없어요". **P1:** 목표 목록은 생성 최신순 `ACTIVE` 4개만, 5개 이상이면 "더보기 · 전체 N개"로 목표 메뉴 이동(목록 밖 선택·진행 세션 유지). 확인하지 않은 복귀 안내가 있으면 상단 배너(`ReturnFeedback.vue`)와 "확인" 버튼 |
| 학습 목표 (`goals`) | 활성/보관 탭, `GoalCard` | 생성·이름 수정·관리 대화상자(이력 없음 → 삭제/보관, 이력 있음 → "목표 보관", 보관 목표 → "다시 활성화"만) |
| 학습 기록 (`history`) | `views/HistoryView.vue`, `services/history-query.js` | **P1:** `GET /api/history`로 10개씩 페이지(처음/이전/번호/다음/마지막, 전체 건수·현재/전체 페이지), 목표·상태 필터와 최신/오래된 순 정렬을 URL에 저장, 조건 변경 시 1페이지. 목표 필터, 세션 상태 표시, 완료 세션 메모. 최신 완료이면서 ACTIVE 목표일 때만 메모 수정 버튼, 그 외는 "읽기 전용". 진행 중·취소·만료 카드는 시작 시각과 미집계 사유를 표시(UX-3) |
| 학습 통계 (`statistics`, P1) | `views/StatisticsView.vue` | 이번 주(월~일, KST) 완료 수·집중 시간·활동일, 월 선택·이전/다음 달, 날짜별 완료 막대(0회 날짜 포함, 오늘 강조), 집계 기준 안내 |
| 집중 화면 (`focus`) | `StudyTimer` 전체 화면 (`afca487` 전에는 `FocusTimer`) | 대시보드와 같은 동작 |
| 타이머 (확장) | `StudyTimer` → 진행 휴식이 있으면 `BreakTimer`, 없으면 `FocusTimer` | 대기 상태는 설정 시간(예: 40:00), 진행 중은 세션 `focusDurationSeconds` 기준. 휴식 중 "휴식 종료", 휴식 종료 후 "다음 집중 시작"·"아니요, 마치기" |
| 사용자 정보·개인설정 (확장) | `UserProfileDialog`, `PreferencesDialog`(`DurationSetting`, `AlarmSettings`) | 상단 사용자 이름 → 정보 모달 → 개인설정: 15·25·40·50분 버튼·직접 입력, 휴식, 알람 ON/OFF·음량·미리 듣기, 기본값 되돌리기 |
| 휴식 안내 (확장) | `BreakStatus`, `BreakReadyDialog` | 다른 메뉴에서 휴식 안내, 휴식 종료 시 선택 대화상자 |
| 사용 가이드 (`guide`, `2c13902`) | `views/GuideView.vue` | 정적 안내: 7단계(목표 → 설정 → 집중 → 직접 완료 → 메모 → 휴식 → 다시 방문), FAQ 5개(`<details>`), 대시보드 링크. API·DB 변경 없음 |
| 대화상자 | `AppDialog` | 목표 입력, 목표 관리, 취소 확인, 완료 직후 메모("메모 없이 넘어가기" 가능; 확장 이후 저장·생략 시 휴식 시작) |

### 9.2 타이머와 서버 동기화

- 모든 API 응답의 `X-Server-Time`과 요청 왕복 시간으로 **서버 시계 기준점**을 갱신하고, `performance.now()`로 경과 시간을 더한다. 브라우저 `Date.now()`는 남은 시간 계산에 쓰지 않는다(브라우저 시계를 40분 앞당겨도 표시가 바뀌지 않음을 확인).
- 남은 시간은 `completionOpensAt − 서버 기준 현재`로 계산한다. 단계는 `idle → running → ready(완료 버튼) → expired(서버 재조회)`이며 자동 완료는 없다.
- 0.5초마다 화면을 갱신하고, 진행 세션이 있으면 30초마다, 그리고 탭 복귀·창 포커스·온라인 전환 시 서버 상태를 다시 조회한다. 이 자동 재조회가 있으므로 하단의 수동 "최신 상태 확인" 버튼은 제거했고(UX-5), 오류 안내의 "상태 다시 조회"만 남겼다.
- **완료 가능 알림(UX-2):** 같은 서버 기준 시각으로 탭 제목을 `MM:SS 집중 중 · 이음` → `완료를 눌러 주세요 (HH:MM까지) · 이음`으로 바꾼다. 진행 안내에 완료 가능 시각(시작+25분), 완료 대기 안내에 완료 기한(시작+55분)을 KST로 표시한다. 페이지가 running→ready 전환을 직접 관찰하면 1회 짧은 알림음(Web Audio)을 재생하고, 알림 권한이 허용되어 있고 탭이 숨겨져 있으면 브라우저 Notification을 띄운다. 오디오 준비와 알림 권한 요청은 "집중 시작" 클릭에서만 한다. 백그라운드 탭의 타이머 지연으로 알림이 늦을 수 있으며 서버 푸시는 범위 밖이다.
- **재방문 만료 안내(UX-4):** 첫 로드·로그인 직후 `GET /focus-sessions?limit=1`의 최근 세션이 EXPIRED이고 이 브라우저에서 아직 안내하지 않은 것이면 1회 안내한다(localStorage `pomodoro.expiredSeen.<userId>`). 읽기 전용 조회라 SD-11(GET은 만료를 저장하지 않음)과 충돌하지 않는다.
- 완료·취소 응답이 유실되거나 `STATE_CONFLICT`가 오면 `GET /focus-sessions/:id`로 최종 상태를 확인한다. 상태 변경 요청은 자동으로 반복하지 않는다.
- **확장 (`afca487`):** 첫 로드·로그인 후 `refresh()`가 `GET /account/preferences`와 `GET /breaks/current`도 함께 조회해 설정과 휴식을 복원한다. 완료 시 위 9.2의 시각 계산은 25분 대신 세션 D를 쓰고, 완료 가능 시각·기한은 각각 시작+D, 시작+D+30분이다. 알람 ON/OFF·음량은 `alarm-preferences.js`로 집중·휴식 종료음(`alarm-audio.js`)에 적용되며, OFF면 소리와 브라우저 알림을 모두 끄고 음량 0은 소리만 끈다. 휴식 종료는 running→ready를 관찰한 경우 1회 알림(`alertBreakReady`).

### 9.3 대표 사용자 시나리오

v1.0 §9.2와 같다. 로컬 Chromium 자동 확인과 실서버 HTTP 확인으로 재현했다.

---

## 10. Docker·JCloud 배포 설계

### 10.1 구현된 구성 [구현 — 로컬 Docker 검증, JCloud HTTP 배포 완료(P0)]

| 파일 | 내용 |
|---|---|
| `Dockerfile` | 4단계 멀티스테이지(`node:24.21.0-bookworm-slim`): ① 의존성 `npm ci --ignore-scripts` ② Vue 빌드 ③ 운영 의존성만 설치 후 better-sqlite3·Argon2id 동작 검사(실패 시 빌드 실패) ④ 런타임: `NODE_ENV=production`, 비루트 `node` 사용자, `/app/data` 소유권, TCP `HEALTHCHECK`, `node backend/src/server.js` |
| `compose.yaml` | `restart: unless-stopped`, `init: true`, 포트 **`127.0.0.1:3000:3000`**, 볼륨 `app-data:/app/data`, `cap_drop: ALL`, `no-new-privileges`, 필수 환경변수 `SESSION_SECRET`·`APP_ORIGINS`, 선택 `TRUST_PROXY` |
| `compose.local.yaml` | 로컬 시연 전용 HTTP 예외(`NODE_ENV=development`, `DEV_CONTAINER_HTTP=1`, localhost Origin). 공개 배포 사용 금지 |
| `deploy/compose.http.yaml` (`e8ad5c4`) | JCloud HTTP 배포용 덮어쓰기: `HTTP_DEPLOYMENT=1`, `TRUST_PROXY=""`, 포트를 `${HTTP_PUBLISH_IP}:${HTTP_PUBLISH_PORT:-3000}:3000`으로 교체(`!override`, Compose ≥ 2.24.4) |
| `scripts/http-smoke.mjs` | 배포 주소 대상 점검(화면 경로, 쿠키 속성, CSRF, 가입·로그인 재발급, 타인 접근 404, 보관 DELETE 409, 로그아웃 후 401, `--after-recreate` 유지 확인) |
| `.env.example` | 환경변수 이름과 설명만 포함 |
| 시연 데이터 | `npm run db:seed` (`DEMO_USERNAME`, `DEMO_PASSWORD`, 선택 `DEMO_READY_SESSION=1`). API를 거치지 않고 목표 4개(1개 보관)와 **합성** 완료 세션 12개를 DB CHECK 제약 안에서 직접 생성한다 |

### 10.2 구현이 요구하는 배포 조건

코드가 정한 다음 조건 때문에 **공개 배포에는 HTTPS 종단이 필수**다.
- 운영 모드는 HTTPS가 아닌 요청을 모두 400으로 거절하고, `APP_ORIGINS`는 `https://`만 허용하며, 쿠키는 `Secure`·`__Host-`다.
- Compose는 호스트 루프백(127.0.0.1)에만 포트를 연다.
- 따라서 JCloud 호스트에 TLS를 종료하는 리버스 프록시가 있어야 하고, 프록시 주소를 `TRUST_PROXY`로 지정해야 한다. 이 프록시와 인증서 구성은 저장소에 없다.

**`TRUST_PROXY` 값 (로컬 Docker로 확인):** 호스트에 둔 리버스 프록시가 `127.0.0.1:3000` 포트 매핑으로 요청을 넘기면, 컨테이너 안의 앱은 그 요청을 루프백이 아니라 **Docker 네트워크 게이트웨이 주소**에서 온 것으로 본다(검증 시 `172.17.0.1`). 그래서 `TRUST_PROXY=loopback`이면 프록시가 붙인 `X-Forwarded-Proto: https`를 신뢰하지 않고 모든 요청을 400으로 거절한다. `TRUST_PROXY`에 그 게이트웨이 IP를 넣으면 HTTPS 요청으로 인정되었다. Compose는 프로젝트별 네트워크를 만들기 때문에 게이트웨이 주소가 `172.17.0.1`과 다를 수 있다. 배포 호스트에서 `docker network inspect`로 실제 값을 확인해야 한다(`docs/report/test-results/docker-a2900cf.log`).

**결정 (2026-12-18, `0d30cc4`): HTTPS 대신 명시적 HTTP 배포 모드.** JCloud 포워딩은 TCP만 전달하고(TLS 없음), 공유 도메인 `s.jedutools.io`의 인증서 권한이 없으며, ACME HTTP-01/TLS-ALPN-01은 외부 80/443이 필요하고 DNS-01은 전용 도메인이 필요해 HTTPS를 적용할 수 없었다. 기본 운영 모드(HTTPS 강제)는 그대로 두고 `HTTP_DEPLOYMENT=1`일 때만 다음을 허용한다.

| 항목 | HTTP 배포 모드 |
|---|---|
| 시작 조건 | `NODE_ENV=production` 필수, `TRUST_PROXY` 지정 시 실패, `APP_ORIGINS`는 `http:` Origin 정확히 1개 |
| 쿠키 | `pomodoro-<공개 포트>.sid` (예: `pomodoro-44153.sid`), `HttpOnly`, `SameSite=Lax`, **`Secure` 없음**, `__Host-` 없음 |
| 헤더 | HSTS·CSP `upgrade-insecure-requests`·COOP 미적용 (비보안 출처에서 COOP는 콘솔 오류를 일으킴) |
| 유지 | 세션 재발급·로그아웃 무효화, CSRF 토큰·Origin, 소유권, 업무 규칙, 해시 |
| 위험 | 비밀번호·쿠키·데이터 평문 전송. 쿠키는 같은 호스트의 다른 포트 서비스에도 전송됨. 브라우저 알림 권한이 제한될 수 있음 |

전용 도메인을 확보하면 `HTTP_DEPLOYMENT` 제거, `APP_ORIGINS`(https), `TRUST_PROXY`(실제 프록시 주소), 포트 루프백 공개로 설정만 바꿔 HTTPS 모드로 돌아갈 수 있다(미실행).

### 10.3 검증 현황

| 항목 | 상태 |
|---|---|
| `docker compose ... config --quiet` | 통과 (Codex 기록) |
| 이미지 빌드 (네이티브 모듈 로딩 검사 포함) | **통과** — Codex(`docker compose -p pomodoro-qa build app`), Claude Code(`a2900cf`에서 `docker build` 독립 재현) |
| 컨테이너 실행·삭제 후 재생성 시 DB·로그인 유지 (개발 모드 HTTP 예외, `scripts/docker-smoke.mjs`) | **통과** — Codex와 Claude Code 모두 실행 |
| 운영 모드 컨테이너: 평문 HTTP 거절, 신뢰 프록시 헤더로 HTTPS 인정, `__Host-`·`Secure` 쿠키, HSTS, 비루트 실행 | **통과** — Claude Code `docker run` 확인 |
| `compose.yaml` 운영 구성 전체 기동(`docker compose up`) | HTTP 덮어쓰기와 함께 기동 확인 (로컬·JCloud) |
| 실제 TLS 인증서·리버스 프록시 | 적용 불가로 미구성 (§10.2) |
| HTTP 배포 Compose 조합 로컬 리허설 (`http-smoke` + 재생성 후 유지 + 비보안 컨텍스트 Chromium) | **통과** (`e8ad5c4`, `docs/report/test-results/http-mode-local-e8ad5c4.log`) |
| JCloud 배포 (P0 `e8ad5c4`, 프로젝트 `pomodoro-prod`, 볼륨 `pomodoro-prod_app-data`, 10.0.4.153:3000 ← 외부 44153) | **완료** — 2026-12-18 03:08 KST, 사용자 실행 |
| 외부 접속: 화면 경로 200, 보호 API 401, 쿠키 속성, 보안 헤더, 위조 `X-Forwarded-Proto` 무시, 교차 출처 POST 403 | **통과** (`jcloud-http-e8ad5c4.log`) |
| 운영 서버 `http-smoke`, 운영 컨테이너 재생성 후 유지 | 미실행 |
| P1 운영 배포 (DB v2) | 미실행 (§10.4) — §10.5로 대체 |
| 확장 포함 `2c13902` Docker 빌드·운영 배포 (DB v1→v5) | **완료** — 2026-12-18 15:47 KST 사용자 실행. `user_version=5`, 무결성·FK 통과, 기존 데이터 유지(사용자 확인), 외부 새 화면·API 응답. GitHub 새 clone `--no-cache` 빌드·실행·재생성 재현 통과 (`docs/report/test-results/deploy-2c13902.log`) |
| 운영 배포 전후 건수 비교, 운영 재생성·`http-smoke` | 미실행 |


### 10.4 P1 배포 절차 (DB v2) [미실행, §10.5로 대체]

1. 운영 SHA·이미지·볼륨·`.env.production` 확인. 같은 프로젝트(`pomodoro-prod`)·볼륨·`SESSION_SECRET` 유지.
2. 실행 중 컨테이너에서 SQLite **backup API**로 `/app/data/pre-p1-<시각>.sqlite` 생성. WAL 때문에 파일 단순 복사는 금지.
3. GitHub push 후 VM에서 승인된 P1 SHA로 `checkout --detach`.
4. `$C build app` → `$C up -d --no-deps app`. 시작 시 v1→v2 자동 변환.
5. 기존 계정·목표·메모·로그인, `user_version=2`, 통계·기록 페이지·대시보드, 재생성 후 유지 확인.

롤백: P0 이미지는 v2 DB로 시작하지 못하므로, 쓰기를 멈추고 백업 복구와 이전 이미지 사용을 함께 판단한다. `user_version`을 임의로 낮추거나 확인 없이 운영 DB를 덮어쓰지 않는다. 복귀 경계는 운영 데이터·시각을 조작하지 않고 격리 테스트로만 확인한다. 상세: `docs/p1-handoff.md`.

### 10.5 확장 버전 배포 절차 (DB v5) [실행 완료, `2c13902`]

P1을 따로 배포하지 않았으므로, `2c13902`를 배포하면 P1과 확장이 함께 올라가고 운영 DB는 v1→v5로 바뀐다. Docker·Compose·환경변수·패키지는 바뀌지 않았다. §10.4보다 이 절이 우선한다(상세: `docs/timer-settings-handoff.md`).

1. 운영 배포 SHA, Compose 프로젝트(`pomodoro-prod`)·볼륨, 환경 파일 위치를 기록한다. 비밀 값은 출력하지 않는다. 로컬 DB를 운영에 복사하지 않는다.
2. better-sqlite3 backup API(또는 앱 정지 후 WAL 포함 일관 복사)로 운영 DB를 **볼륨 밖 비공개 경로**에 백업한다. 실행 중 DB 파일만 복사하지 않는다.
3. GitHub push 후 VM에서 `git checkout --detach 2c13902`.
4. 기존 HTTP Compose 절차로 `build app` → `up -d --no-deps app`. 앱 컨테이너는 하나만 실행한다(v4 재구성 중 다른 프로세스 금지). `down -v` 금지. 볼륨·`SESSION_SECRET`·Origin·포트 유지.
5. 기존 계정·목표·기록·메모·로그인 보존과 `user_version=5`를 먼저 확인한다.
6. 집중 1분·휴식 1분으로 설정 저장 → 재로그인 후 유지 → 집중 → 완료 → 메모 → 휴식 → 새로고침 복원 → 이어가기 → 다음 집중 길이 → 취소. 별도로 휴식 종료 시 "마치기", 실제 알람 소리, 사용 가이드 메뉴를 확인한다. 끝나면 설정을 25분·5분으로 되돌린다.
7. 외부 주소의 화면·API 401·보안 헤더·CSRF 거절을 다시 확인한다.

롤백: 앱을 멈춘 뒤 **배포 전 DB 백업과 이전 이미지를 함께** 복원한다. 이전 이미지만 다시 띄우면 v5 DB를 열지 못한다. 백업 이후 생긴 기록은 사라질 수 있다.

---

## 11. 테스트 전략 및 요구사항 추적 (실제)

**시간 제어:** `createApp({ now })`에 테스트 시계를 주입한다(`backend/tests/helpers.js`의 `advance`, `at`). 테스트 DB는 `:memory:` 또는 OS 임시 디렉터리다. **실행:** `npm test`(= `node --test --test-isolation=none backend/tests/*.test.js`). 결과는 `d6c2a09` 기준 43/43, `e8ad5c4` 기준 47/47, `5fe3c94` 기준 51/51, **`afca487`·`2c13902` 기준 55/55 통과**.

| 그룹 | 테스트 파일 (건수) | 대응 설계 |
|---|---|---|
| AUTH / SECURITY | auth-http (11), auth-security (5), auth-service (7), session-store (7), config (6), server (2) | §6 |
| HTTP 배포 모드 | http-deployment (3) | §10.2 |
| P1 | p1 (4) — v1→v2 변환, 기록 페이지·실효 만료 필터, KST·월요일 주간·보관 완료 집계, 복귀 안내·확인 멱등·CSRF | §4.4, §8.7 |
| 확장 | timer-settings (3) — 설정 검증·시작 시 저장·1분 경계·통계/정보 분 합계, 휴식 멱등·복원·READY·이어가기 멱등·종료, D+30분 GET 무변경 만료 / timer-migration (1) — v2→v5 보존·불변 트리거 | §4.5, §5.1, §5.2, §8.8 |
| GOAL / SESSION / NOTE / SUMMARY / CON / FAIL | study (6) | §4, §5, §7, §8 |
| 독립 QA (저장소 외) | `docs/report/test-results/qa-scripts-1f21d4e/` 16건 — 타인 데이터 변경 거절 + DB 불변, 경계 표, DB 제약, 다중 연결 경쟁 | §4.2, §6.4, §7 |
| 독립 QA P1 (저장소 외) | `docs/report/test-results/qa-scripts-p1-5fe3c94/` 4건 — 타인 기록·통계·안내 거절 + DB 불변, 안내 저장 실패 시 완료 롤백, KST 날짜 차이·취소 미생성·확인 후 기록 불변, 쿼리 검증·P0 목록 계약 | §8.7 |
| 독립 QA 확장 (저장소 외) | `docs/report/test-results/qa-scripts-timer-afca487/` 4건 — 타인 휴식·설정 요청 404 + DB 불변, 인증·CSRF·필드 검증, 40분 경계·70분 만료·통계, 이어가기 동시 요청·보관 목표 롤백 | §5.1, §5.2, §7, §8.8 |
| UI | `npm run test:browser` (Playwright, 선택) — UX-1~5 회귀 단계 포함 (`07763b4`), `node scripts/p1-browser-smoke.mjs` — P1 화면 (`5fe3c94`), `node scripts/timer-browser-smoke.mjs` — 사용자 정보·설정·휴식·사용 가이드 (`afca487`·`2c13902`) | §9 |
| DEPLOY | `scripts/docker-smoke.mjs`, `scripts/http-smoke.mjs` (배포 주소 대상, 저장소 테스트 외) | §10 |

저장소 테스트 보강 권장 사항(QA-06)은 `docs/report/local-verification.md` 7.3절을 따른다.

---

## 12. 설계 결정 기록 (v1.0 + 구현 반영)

v1.0 §12의 TECH-01~05, ARCH-01, DATA-01~03, API-01, SD-08~13, AUTH-OVERRIDE-01은 유지한다. 변경·추가 결정은 다음과 같다.

| 결정 | 내용 | 이유 | 영향 / 포기한 것 |
|---|---|---|---|
| **ARCH-02 (변경)** | Controller/Service/Repository → **Route + Service 2계층**, SQL은 `domain.js` 안에 | API 21개 규모에서 파일 분리보다 트랜잭션 경계와 규칙을 한곳에서 읽기 쉬움. v1.0도 "코드 양이 작으면 합칠 수 있다"고 허용 | `domain.js`에 규칙이 집중됨. 저장소 계층 단독 테스트 불가 |
| DATA-04 | 시각을 INTEGER epoch ms로 저장 | 25/55분 경계를 정수 비교와 CHECK 제약으로 정확히 보장 | DB를 직접 볼 때 변환 필요 |
| DATA-05 | 최신 완료 판정 `ended_at DESC, id DESC` 확정 | 동률에도 결정적 결과 | — |
| SD-08a | 자체 `SQLiteStore` + `revoked_sessions` | 7일/14일 개별 검사, 로그아웃·만료 세션이 늦게 도착한 저장으로 부활하는 것을 차단 | 외부 스토어 라이브러리 미사용, 직접 테스트 필요(7건) |
| SD-08b (QA-02) | 시작 시 + 1시간 주기 만료 세션 정리 | 재방문 없는 만료 행 누적 방지 | 7일 이내 익명 세션 수 상한은 없음 |
| SD-13a | CSRF = 세션 동기화 토큰(응답 헤더 전달) + Origin 정확 일치 + Fetch Metadata | 쿠키 인증 CSRF 방어(OWASP 권장 조합) | 로그인 전 토큰 발급용 세션 생성 |
| SD-13b | 운영 모드 HTTPS 강제, `TRUST_PROXY` 명시 시에만 프록시 헤더 신뢰 | 평문 자격증명 전송 방지, 헤더 위조 차단 | 배포에 TLS 프록시 필수(§10.2) |
| UI-01 (변경, `a2900cf`) | 처음엔 상태값으로 화면 전환 → **Vue Router 4 history 모드**로 변경 | 메뉴 이동이 브라우저 방문 기록에 남지 않아 뒤로가기 시 사이트를 벗어나는 문제가 사용자에게서 보고됨 | 의존성 1개 추가. 공유 상태는 App.vue에 유지 |
| UI-02 | `X-Server-Time` 기반 서버 시계 보정 | 브라우저 시계 오차·조작과 무관한 표시 | 응답 헤더 계약 추가 |
| AUTH-POLICY-02 | 비밀번호 최소 8자 | 사용자 최신 승인 | 보안 강도 저하(§0.1 보안 평가) |
| GOAL-POLICY-01 (QA-01) | ARCHIVED 목표 DELETE 409 | FR-02-04 "보관 목표 영구 삭제 미제공" 준수 | 삭제하려면 재활성화 후 삭제 |
| OPS-01 | 시연 데이터 CLI 시드 (API 우회 합성 기록) | 25분 대기 없이 복귀 시연 데이터 준비 | 실제 사용 기록이 아님을 시연·보고서에 명시해야 함 |
| UX-01 (`f379860`) | 복귀 시 기본 목표 = 최근 완료가 가장 늦은 ACTIVE 목표 | 최근 생성 목표가 선택되어 "완료한 학습 없음"이 보이던 문제(사용성 평가). F-06 복귀 맥락의 목적에 맞춤 | 사용자가 마지막으로 **선택한** 목표는 저장하지 않음 |
| UX-02 (`af8f66b`) | 25분 경과 시 탭 제목·알림음·브라우저 알림, 완료 기한 표시 | 완료는 55분 전 명시적 클릭이 필요하므로 놓치면 만료됨 | 권한 거부·소리 차단 시 제목 변경만 남음. 서버 푸시 미구현 |
| UX-03 (`33c63fc`) | 취소·만료 기록 카드에 사유와 시작 시각 표시 | 빈 카드로는 미집계 이유를 알 수 없었음 | — |
| UX-04 (`a667c24`) | 다시 열 때 만료 세션 1회 안내 | 페이지를 닫은 동안 만료되면 이유를 알 수 없었음 | 브라우저별 기록이라 다른 기기에서 한 번 더 보일 수 있음. 요청 1회 추가 |
| UX-05 (`07763b4`) | 가입 후 자동 로그인(기존 API 조합), 로그인 만료 안내, 수동 새로고침 버튼 제거 | 가입 직후 재입력 부담, 만료 시 이유 없는 로그아웃, 기술적 버튼 정리 | 가입 API 계약은 유지(세션 미생성). 만료 안내는 localStorage 표시 기반의 추정 |
| DEPLOY-01 (`0d30cc4`) | HTTPS 기본값 유지 + `HTTP_DEPLOYMENT=1` 명시적 예외 | JCloud에서 TLS 불가. 기본값 완화 시 이후 HTTPS 환경에서도 약한 설정이 쓰일 위험 | 평문 전송·`Secure` 없는 쿠키를 제한사항으로 보고 |
| DEPLOY-02 | 쿠키 이름에 공개 포트 포함 (`pomodoro-44153.sid`) | 공유 호스트명의 다른 포트 서비스와 쿠키 이름 충돌 방지 | 쿠키 격리는 아님 |
| SCOPE-P1 (2026-12-18) | 사용자 결정으로 P1 F-07·F-08과 화면 개선 2건을 범위에 추가. P2는 제외 유지 | P0 완료 후 남은 기간 활용 | 문서·보고서 범위 갱신 |
| API-P1-01 | 페이지 기록은 새 `GET /api/history`, 기존 목록 API 유지 | 승인된 P0 응답 계약(배열) 보존 | 비슷한 조회 API 2개 공존 |
| RET-01 | 복귀 기준: 직전 완료와 KST 날짜 차이 ≥ 3, 완료 시에만, 완료와 같은 트랜잭션, 확인 상태 서버 저장 | 기획이 구현 전 결정으로 남긴 "공백 판정 기간·중복 정책"을 확정. 체감 날짜와 일치, 부분 성공 방지, 기기 간 일관성 | 3일은 사용자 연구 없이 정한 값. 미확인 최신 1건만 표시 |
| STAT-01 (`afca487`에서 STAT-02로 대체) | 집중 시간 = 완료 수 × 25분, KST 완료 날짜 기준, 보관 목표 포함, 이번 주는 서버 현재 주 | 집중 단위와 일치, BR-C04(보관이 성취를 지우지 않음) | 실제 경과 시간과 다를 수 있음 |
| DATA-06 (`c716cbb`) | `user_version` 기반 시작 시 자동 변환 | 별도 도구 없이 기존 볼륨 갱신 | 역방향 호환 없음 → 배포 전 백업 필수 |
| UI-P1 | 대시보드 목표 최신 4개 + 더보기, 기록 10개 페이지·필터·정렬 URL 저장 | 목표·기록이 많아질 때 화면 길이와 탐색성 | 대시보드에서 오래된 목표는 목표 메뉴로 이동해야 선택 |
| SCOPE-TIMER (2026-12-18) | 사용자 승인으로 사용자 정보·개인설정·가변 집중 시간·휴식 타이머를 범위에 추가 (최초 "제외"·P2 항목) | 사용자 요구 | 기능명세서 F-03 "25분 고정"과 충돌 → §0.1로 해소 |
| TIMER-01 | 집중 시간을 **시작 시 세션에 저장**하고 트리거로 변경 금지 | 진행 중 설정 변경이 판정·통계를 흔들지 않음. 클라이언트가 시간을 보내지 않는 원칙 유지 | 세션 테이블 재구성(v4) 필요 |
| TIMER-02 | 완료 유예 30분 고정 | 짧은 집중에도 충분한 유예, 긴 집중에 과도하지 않은 유예. 기본 25분에서 최초 규칙과 동일 | 사용자가 유예를 바꿀 수 없음 |
| STAT-02 | 집중 시간 = 완료 세션 저장 시간의 합 (통계·사용자 정보), 휴식 제외 | 세션마다 D가 달라 횟수×25가 틀린 값이 됨 | 실제 경과 시간과 다를 수 있음 |
| BREAK-01 | 휴식을 `break_sessions` 테이블·별도 API로 저장, 완료와 분리된 요청 | 새로고침·재로그인 복원, 휴식 실패가 완료를 되돌리지 않음 | 완료~휴식 시작 사이의 재시도는 브라우저 `localStorage` 신호에 의존 |
| BREAK-02 | 이어가기 = 휴식 해제·집중 생성·연결을 한 트랜잭션, 반복 시 같은 세션 | 중복 클릭·응답 유실에도 집중 1개, 실패 시 휴식 유지 | — |
| DATA-07 | `migrate.js` 순차 변환기(FK OFF → 단일 IMMEDIATE → `foreign_key_check` → FK ON) | v4 테이블 재구성을 안전하게 포함 | 역방향 호환 없음, 단일 프로세스 전제 |
| UI-GUIDE (`2c13902`) | 화면 내 사용 가이드 메뉴 (정적) | 첫 사용자가 직접 완료 규칙·휴식 흐름을 앱 안에서 확인 | 메뉴 5개로 늘어 중간 폭에서 메뉴 가로 스크롤 |

---

## 13. 현재 상태와 남은 작업

### 13.1 상태 (최신 커밋·운영 `2c13902`)

| 항목 | 상태 |
|---|---|
| F-01~F-06 백엔드·Vue | **구현, 로컬 검증 완료, JCloud 운영 중(HTTP)** |
| P1 F-07·F-08, 기록 페이지·대시보드 4개, DB v2 | **구현, 로컬 검증 완료** (51/51, 독립 QA 4/4, Chromium) — **운영 배포 완료** (`2c13902`에 포함) |
| 사용자 정보·개인설정·가변 집중·휴식, DB v3~v5 (`afca487`), 사용 가이드 (`2c13902`) | **구현, 로컬 검증 완료** (55/55, 독립 QA 4/4, Chromium) — **운영 배포 완료** (2026-12-18 15:47 KST, DB v5) |
| API 21개 + P1 4개 + 확장 7개 = 32개 | **구현, 본 문서 §8과 일치** |
| 자동화 테스트 | **55/55 통과** (+ 독립 QA 16/16, P1 4/4, 확장 4/4) |
| 로컬 실서버·Chromium 흐름 | **확인** |
| QA-01, QA-02 | **수정 반영** (`dffb969`, `d6c2a09`) |
| Docker 빌드·실행·볼륨 영속성 | **로컬 검증 완료**, JCloud에서 빌드·기동 |
| JCloud·외부 접속 | **HTTP로 배포·외부 확인** (`e8ad5c4` → `2c13902`). 운영 재생성·`http-smoke` 미실행. HTTPS 적용 불가 |
| 보고서·README·영상·제출 | 진행 중 |

### 13.2 위험

| 위험 | 심각도 | 대응 |
|---|---|---|
| HTTP 평문 운영 | 보안 | 제한사항으로 보고. 전용 도메인 확보 시 HTTPS 모드로 전환 |
| 배포 시 DB v1→v5 변환(v4 테이블 재구성) | 중간 | 배포 전 일관된 백업, 단일 앱 프로세스, 백업+이전 이미지 롤백 (§10.5) |
| 실제 소리·OS 알림, Safari·Firefox·실기기 | 낮음~중간 | 미검증. 제한사항으로 보고 |
| 배포 호스트에서의 Docker 동작 | 낮음~중간 | JCloud 빌드·기동 확인. 재생성·볼륨 유지는 운영에서 미확인 |
| `TRUST_PROXY` 잘못 설정 | 향후 HTTPS 전환 시 높음 | HTTP 모드는 지정 시 시작 실패. HTTPS 전환 시 실제 게이트웨이 확인 (§10.2) |
| 로그인 무제한 + 8자 비밀번호 | 보안 | 제한사항으로 보고 |
| 익명 세션 7일 내 누적 | 낮음~중간 | 주기 정리로 완화. 제한사항으로 보고 |

---

## 14. v1.0 → v1.1 변경 요약

| 절 | 변경 |
|---|---|
| 0.1 | 비밀번호 8~128, 보관 목표 DELETE 409, 2계층 구조 추가 |
| 2 | 실제 고정 버전, helmet·fontsource·Playwright 추가 |
| 3 | 실제 구성도·폴더 구조, 개발 프록시, 종료 처리 |
| 4 | 실제 테이블명·INTEGER ms·DDL 제약·인증 테이블, 최신 판정 기준 확정 |
| 5 | 오류 코드 매핑, 만료 저장 시점, 취소 55분 정각 처리 |
| 6 | 세션 스토어·쿠키·CSRF·HTTPS 강제·만료 정리 등 구현 세부 |
| 7 | 작업별 트랜잭션 순서, 다중 연결 검증 |
| 8 | 403·`HTTPS_REQUIRED`·`X-Server-Time`·`X-CSRF-Token`, `limit` 최대 1000, 경로 ID 400, `goalId` 숫자, 가입 후 자동 로그인 없음, DELETE 409(보관) |
| 9 | 실제 화면 구성(Vue Router 포함), 서버 시계 동기화, 사용성 개선 UX-1~5(기본 목표, 완료 가능 알림, 기록 카드 사유, 재방문 만료 안내, 가입 후 자동 로그인·만료 안내) |
| 10 | 실제 Dockerfile·Compose, HTTPS 필수 조건, `TRUST_PROXY` 게이트웨이 확인 결과, 로컬 Docker 검증 결과, 결정 대기 표시 |
| 11~13 | 실제 테스트 구성·결과, 결정 기록 추가, 현재 상태 |
| **추가 개정 (2026-12-18 오후)** | |
| 4.4 | P1 DB v2(`return_feedback`, 완료 집계 인덱스, 자동 변환, 역방향 호환 없음) |
| 8.7 | P1 API 4개(기록 페이지, 통계, 복귀 안내 조회·확인)와 복귀 안내 생성 규칙 |
| 9 | 통계 화면, 복귀 배너, 기록 페이지·필터·정렬, 대시보드 목표 4개 |
| 10 | HTTPS 불가 결정과 HTTP 배포 모드, JCloud 배포 결과, P1 배포 절차 |
| 11~13 | 테스트 51개·P1 QA, DEPLOY·P1 결정 기록, 상태·위험 갱신 |
| **추가 개정 2 (2026-12-18 저녁)** | |
| 0.1, 1 | 25분 고정 → 설정 시간 D, 완료 구간 [D, D+30분), 휴식 범위 편입, 통계 집계 변경 |
| 3.3 | 실제 폴더 구조 갱신 |
| 4.1, 4.2, 4.4, 4.5 | 스키마 v5, D 기준 CHECK, `user_preferences`·`break_sessions`, 불변 트리거, `migrate.js` |
| 5.1, 5.2 | 가변 집중 판정, 휴식 상태 전이 |
| 7 | 휴식 시작·이어가기·설정 저장의 트랜잭션 |
| 8.8 | 확장 API 7개 (총 32개) |
| 9 | 타이머·사용자 정보·개인설정·휴식 화면, 사용 가이드 |
| 10.3, 10.5 | 확장 버전 미배포 표시, v5 배포·롤백 절차 |
| 11~13 | 테스트 55개·확장 QA, 결정 기록(SCOPE-TIMER 등), 상태·위험 갱신 |

**문서 종료.**
