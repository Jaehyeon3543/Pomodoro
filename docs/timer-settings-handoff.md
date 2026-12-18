# Claude 인계 — 사용자 정보·개인설정·집중/휴식

## 범위와 승인

2026-12-18 사용자 요청으로 기본25분 고정·휴식 제외 규칙을 확장했다. 배포는 Claude 담당이며 이번 작업은 로컬 구현/커밋까지다. docs/report/는 수정하지 않았다. 기존 HTTP Compose, 환경변수, 패키지/lockfile는 변경하지 않았다. 과거 docs/p1-handoff.md의 DB v2 설명보다 이 문서의 v5를 우선한다.

## 화면

- 로그아웃 옆 사용자 이름 → 사용자 정보: 아이디·가입 시각·완료 수·설정 집중 시간 합계·마지막 완료. 개인설정 버튼으로 모달 진입.
- 집중 빠른 선택15/25/40/50분 + 직접 입력1~180분 정수. 휴식1~60분, 알람ON/OFF·음량0~100. 기본25/5/ON/60. 서버 계정별 저장.
- 진행 중 집중/휴식은 시작할 때 저장한 길이를 유지. 설정 변경은 다음 타이머에 적용.
- 명시적 집중 완료 → 메모 저장/생략/창 닫기 → 휴식 시작. 일반 과거 메모 편집은 휴식 시작 안 함. 완료와 메모/휴식 API는 분리하므로 후속 실패가 완료를 취소하지 않음.
- 휴식 새로고침/재로그인 복원, 다른 메뉴에 상태 표시. 끝나면 계속/종료 선택. 계속은 같은 목표로 새 집중, 종료는 대시보드. 휴식 중 종료 가능. 보관 목표 이어가기는 거절하고 휴식 상태를 보존하므로 종료를 선택할 수 있음.
- 집중 중복 제한 유지. 휴식 선택이 남아 있으면 직접 집중 시작 거절. 휴식은 완료 수/시간 통계에서 제외.
- localStorage의 pomodoro.pendingBreak.<userId>는 완료 후 휴식 시작 재시도 안내용이고 인증/서버 상태 기준이 아님. 서버가 휴식을 보관한다.

## 시간/API 변경

집중 시간은 세션 생성 시 계정 설정을 스냅샷으로 저장한다. 완료 구간은 시작+집중 시간 이상, 시작+집중 시간+30분 미만이다. 정확히 마감부터 만료된다. 기본25분은 기존25~55분과 동일하다. GET 실효 상태는 집중 DB 상태를 갱신하지 않는다. 이력/통계/프로필 모두 저장한 집중 시간을 사용하며 과거 기록은25분으로 보존한다.

추가 API(모두 /api, 인증 필요, 변경 요청 기존CSRF/Origin 적용):

| 메서드·경로 | 내용 |
| --- | --- |
| GET /account/profile | id, username, createdAt, completedSessionCount, focusMinutes, lastCompletedAt |
| GET /account/preferences | focusMinutes, breakMinutes, alarmEnabled, alarmVolume |
| PUT /account/preferences | 위4개 필드 전체를 전달, 저장한 설정 반환 |
| GET /breaks/current | 현재 휴식 또는 null. 시간이 지났으면 실효 READY |
| POST /focus-sessions/:sessionId/break | 완료 세션의 휴식 시작/기존 휴식 반환. 빈 본문 |
| POST /breaks/:breakId/continue | 기한 후 같은 목표 새 집중. 빈 본문, {break,session} |
| POST /breaks/:breakId/stop | 종료. 빈 본문, {break,session:null} |

성공은 기존 {data:...}, 오류는 {error:{code,message}}다. 집중 응답의 focusDurationSeconds는 이제 기록된 길이다. 목표 소유권·메모 최신성·명시적 완료·인증 규칙은 유지했다. 휴식 source_session_id 유일성/사용자당 RUNNING 유일성과 즉시 트랜잭션으로 중복 시작·이어가기를 막는다. 동일 휴식 이어가기 재요청은 이미 만든 다음 집중을 반환한다. 종료한 휴식 재시작은 하지 않는다.

## 핵심 변경 파일

- backend/src/db/003-preferences.sql, 004-variable-focus.sql, 005-breaks.sql, migrate.js, index.js
- backend/src/services/: timer-policy, session-json, preferences-validation, preferences, profile, focus-lifecycle, domain, history, statistics, return-feedback, break-json/repository/start/decision
- backend/src/routes/account.js, breaks.js 및 app.js 연결
- frontend/src/components/: UserProfileDialog, PreferencesDialog, DurationSetting, AlarmSettings, BreakTimer, BreakStatus, BreakReadyDialog, StudyTimer, FocusTimer
- frontend/src/services/: timer-format, alarm-preferences/audio, focus-alert, preferences-model, break-state; composables/usePreferences.js
- frontend/src/App.vue, views/HistoryView.vue, StatisticsView.vue, styles/account.css, break.css, main.js
- backend/tests/timer-settings.test.js, timer-migration.test.js, p1.test.js; scripts/timer-browser-smoke.mjs 및 기존 browser-smoke.mjs의 휴식 종료 단계

## 배포: 기존 DB 반드시 백업

1. 현재 배포 커밋과 Compose 프로젝트/볼륨 이름을 기록한다. 로컬 테스트 DB를 복사하지 않는다.
2. 기존 앱의 better-sqlite3 backup API 또는 SQLite online backup으로 운영 DB의 일관된 백업을 볼륨 밖의 비공개 경로에 확보한다. 간단히 파일을 복사하려면 먼저 앱을 정지하고 WAL까지 포함한 일관성을 확보해야 한다. 실행 중 DB 파일만 복사하지 않는다.
3. 변경 커밋을 포함해 기존 HTTP Compose 절차로 이미지를 다시 빌드한다. 기존 볼륨·SESSION_SECRET·Origin/포트 설정을 유지한다. down -v 금지.
4. 시작 시 v1/v2에서 v5로 자동 업그레이드된다. 004는 집중 테이블을 재구성하므로 마이그레이션 중 다른 앱 프로세스를 붙이지 않는다. 단일 BEGIN IMMEDIATE에서 누락된 버전을 적용하고 foreign_key_check 후 커밋, FK는 다시 활성화한다.
5. 로그/상태 및 DB user_version=5, foreign_keys/foreign_key_check를 확인한다. 기존 계정 로그인·기존 목표/메모/이력 확인 후 새 설정/휴식을 검증한다.
6. 구버전 코드로 단순 되돌리면 v5 호환을 보장하지 않는다. 롤백은 앱 정지 후 배포 전 DB 백업과 해당 구버전 이미지를 함께 복원한다. 업그레이드 이후 새 데이터는 별도 보존 계획 없이 사라질 수 있다.

HTTPS 설정은 변경하지 않았다. HTTP에서 Notification 미지원/거부는 정상적으로 무시하며 소리는 브라우저 사용자 동작·권한에 따름. 외부 실제 소리·OS 알림, Firefox/Safari/실기기, 최신 Docker 이미지 빌드/배포는 이번 작업에서 검증하지 않았다.

## 검증 재현

```bash
npm test
npm run build -w frontend -- --logLevel error
# 필요시 CHROMIUM_PATH=/설치된/chrome 지정
npm run test:browser
node scripts/p1-browser-smoke.mjs
node scripts/timer-browser-smoke.mjs
```

백엔드55개 통과. Chromium에서는 기존P0/P1 회귀와 새 설정/15·25·40·50분 버튼/직접 입력/진행 시간 고정/메모 저장·생략/휴식 복원/계속·종료/모바일 넘침을 확인했다. 테스트는 임시 DB와 주입 시계를 쓰며 운영 DB를 변경하지 않는다. 실제 명령과 제한은 docs/test-results.md 참조.

배포 후: 기존 계정 기록 보존 → 개인설정 저장/재로그인 복원 → 1분 집중 완료 → 메모 → 1분 휴식 → 계속 → 새 집중의 설정 길이 → 취소 → 휴식 종료 선택을 확인한다. 테스트 후 원래25/5 설정으로 돌리고 테스트 기록 정리는 사용자 승인 범위에서만 한다.

## 후속 변경: 사이트 사용 가이드

로그인 후 주 메뉴에 사용 가이드(`/guide`)를 추가했다. 목표→설정→집중→명시적 완료→메모→휴식→복귀의7단계, FAQ5개, 대시보드 링크를 제공한다. GuideView.vue와 App.vue/router.js 연결, 중간 화면 너비에서 메뉴가 넘치지 않게 styles.css를 조정했다. API/DB/환경변수 변경은 없다. 프론트 재빌드가 필요하며 배포 후 메뉴·직접 주소 새로고침·FAQ·모바일을 확인한다. 기존 타이머 브라우저 스크립트에 가이드 단계가 추가됐다.
