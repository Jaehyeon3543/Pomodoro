# P1 구현·Claude 배포 인계

## 범위와 상태

사용자 최신 지시: Codex는 P1 구현을 완료하고 배포는 Claude가 담당한다. 이 변경에서 SSH 접속·원격 push·서버 배포·운영DB 수정은 하지 않았다. `docs/report/`, CLAUDE.md 및 사용자가 정리 중인 reference 파일은 수정하거나 커밋에 포함하지 않았다.

기준 커밋은 P0+UX+HTTP 준비+사용자 안내가 있는 `5aab6be`다. 이후 이번 P1 작업을20개 커밋으로 구성했다. 마지막 인계 커밋 SHA는 `git rev-parse HEAD`로 확인한다.

### 사용자 요청 반영

- F-07: /statistics에서 월별 날짜별 완료 횟수/완료 횟수×25분, 현재 주(월요일~일요일) 완료 횟수·분·활동일. 모든 날짜는 KST, 보관 목표 포함, 취소/만료 제외,0건 날짜 포함.
- F-08: 마지막 완료일과 새 완료일의 KST 날짜 차이≥3인 새 완료에 응원 안내. 첫 완료 제외. 발생 정보는 완료와 같은 트랜잭션에서 저장하고 확인 상태는 서버에 영속 저장한다. 확인 전에는 기기별로 같은 안내가 보일 수 있으며 확인 이후에는 다시 표시하지 않는다.
- 대시보드: 생성 최신순 ACTIVE 목표4개,5개 이상 더보기→학습 목표. 목록 밖 최근 선택/진행 목표는 타이머와 맥락을 유지한다.
- 기록: 페이지당10개, 목표/상태 조합 필터, 시작 시각+ID 최신/오래된 순. 필터 변경 시1페이지, URL query/뒤로가기/재조회 유지. 요청 페이지가 범위를 넘으면 마지막 페이지로 보정. 해당 조건에 기록이 없으면 빈 상태.
- 기존 Claude UX1~5와21개 P0 API의 경로/본문은 유지한다. P2 워밍업·가변 타이머·보상 기능은 추가하지 않았다.

## 핵심 변경 파일

| 영역 | 파일 |
| --- | --- |
| DB v2 | backend/src/db/index.js, 002-return-feedback.sql |
| 집계/조회/피드백 | backend/src/services/calendar.js, history.js, statistics.js, return-feedback.js, domain.js |
| API 연결 | backend/src/routes/history.js, statistics.js, return-feedback.js, app.js |
| 화면 | frontend/src/App.vue, router.js, views/HistoryView.vue·StatisticsView.vue, components/ReturnFeedback.vue, services/history-query.js, styles.css |
| 검증 | backend/tests/p1.test.js, scripts/p1-browser-smoke.mjs, browser-smoke.mjs |
| 문서 | README.md, docs/user-guide.md, manual-verification.md, implementation-log.md, test-results.md |

## P1 API 4개 (추가)

모두 기존 인증 세션과 `{data:...}`/`{error:...}` 형식을 사용한다.

### GET /api/history

query: `page`(기본1), `sort`(`newest` 기본/`oldest`), `status`(선택: IN_PROGRESS/COMPLETED/CANCELLED/EXPIRED), `goalId`(선택).

```json
{
  "data": {
    "items": [{"id": 1, "goalId": 1, "status": "COMPLETED", "startedAt": "UTC ISO", "endedAt": "UTC ISO", "note": {"content": "메모"}}],
    "page": 1,
    "pageSize": 10,
    "total": 23,
    "totalPages": 3
  }
}
```

실제 시간은ISO이며 endedAt/note는 null 가능. 시간상 만료도EXPIRED 필터에 포함하며 GET은 집중 상태를 저장 변경하지 않는다. count+페이지 읽기는 동일 SQLite read transaction에서 수행한다. 기존 GET /focus-sessions 배열 응답은 변경하지 않았다.

### GET /api/statistics

query: `from`, `to`(YYYY-MM-DD, 양끝 포함, 최대366일). 미지정 시 오늘까지28일. 반환: timezone/today/from/to/days(date,completedSessionCount,focusMinutes)/period(completedSessionCount,focusMinutes,activeDays)/currentWeek(from,to와 동일 집계 필드).

현재 주는 선택한 월과 별개로 서버 현재 KST 주를 의미한다. 화면의 월별 표는from~to로 조회한다. 이는 실제 집중도 측정이나 달력 출석 보상이 아니라 COMPLETED 세션에 기반한 기록 집계다.

### GET /api/return-feedback

`{data:{feedback:null}}` 또는 `{data:{feedback:{sessionId,gapDays,goalTitle,completedAt,message}}}`. 아직 확인하지 않은 최신 안내를 반환한다. GET은 확인 상태를 저장하지 않는다.

### POST /api/return-feedback/:sessionId/acknowledge

본문 없음. 인증·소유권·Origin/CSRF 검사. `{data:{acknowledged:true}}`. 반복 확인은 동일 성공 응답이며 완료/집계/메모를 변경하지 않는다.

## DB v2 및 배포 전 주의

앱 시작 시 v1 DB에 자동으로 v2 마이그레이션을 적용한다. 계정·목표·기록·메모·auth_sessions는 변경/삭제하지 않는다. 추가 테이블return_feedback과 인덱스, PRAGMA user_version=2만 반영한다. 기존 과거 완료에 안내를 소급 생성하지 않는다.

**배포 전에 운영 SQLite의 일관된 백업을 생성해야 한다.** 단순 실행 중 DB 파일만 복사하면 WAL 변경이 누락될 수 있다. 현재 배포의 실제 프로젝트명·디렉터리·환경 파일·DB 경로를 먼저 확인한다.

기존 Docker/HTTP 배포 구조는 변경하지 않았다. 실제 환경 확인 후 다음과 같은 절차로 갱신한다. 아래는 인계용 예시이며 Codex가 실행한 명령이 아니다.

```bash
# 운영 서버에서 실제 저장소 디렉터리로 이동한 뒤 실행
# 1. 같은 프로젝트의 현재 이미지/컨테이너/볼륨과 배포 SHA 기록
sudo docker compose -p pomodoro-prod --env-file .env.production -f compose.yaml -f deploy/compose.http.yaml ps

# 2. 기존 컨테이너 내 SQLite backup API로 별도 스냅샷 생성(비밀번호/쿠키 출력 없음)
sudo docker compose -p pomodoro-prod --env-file .env.production -f compose.yaml -f deploy/compose.http.yaml exec -T app node --input-type=module -e 'import Database from "better-sqlite3"; const db=new Database(process.env.DB_PATH); try {const path="/app/data/pre-p1-"+Date.now()+".sqlite"; await db.backup(path); console.log("Backup created:",path);} finally {db.close();}'

# 3. 승인된 최신 코드를 가져와 SHA 확인. 운영의 로컬 수정은 덮어쓰지 말 것.
git status --short
git fetch origin
# 사용자 승인/원격 push 후 실제 P1 SHA를 지정
git checkout <P1_COMMIT_SHA>

# 4. 기존 볼륨/시크릿을 유지하며 새 이미지로 재생성
sudo docker compose -p pomodoro-prod --env-file .env.production -f compose.yaml -f deploy/compose.http.yaml build app
sudo docker compose -p pomodoro-prod --env-file .env.production -f compose.yaml -f deploy/compose.http.yaml up -d --no-deps app
```

백업은 파일 경로를 따로 기록하고 필요하면 서버의 보호된 디렉터리에도 복사한다. Git/보고서에 실제DB를 넣지 않는다. `down -v`, volume prune, system prune은 금지한다.

**롤백:** 이전 v1 앱은user_version2 DB를 지원하지 않으므로 이미지 SHA만 되돌리면 기동 실패한다. 장애 시 새 쓰기를 중단하고 일관된 백업 복구와 이전 이미지 사용을 함께 판단해야 한다. 백업 시점 이후의 변경이 사라질 수 있으므로 확인 없이 DB를 교체하거나 user_version을 임의로 낮추지 않는다.

## 실제 검증 결과

- P1 핵심4개 통과: v1 데이터 보존,10개 페이지/실효 만료 필터, KST/월요일 집계,3일 복귀/확인 멱등성/CSRF.
- `npm test`: **51개 통과**, 기존 HTTP 모드 테스트 포함.
- `npm run build -w frontend -- --logLevel error`: 통과.
- `CHROMIUM_PATH=... npm run test:browser`: Claude UX1~5 기존 단계 통과.
- `CHROMIUM_PATH=... node scripts/p1-browser-smoke.mjs`: 최신4개/더보기7개, 25기록10/10/5페이지, 상태·정렬·reload, 모바일 월별 통계(가로 넘침 없음),3일 복귀 완료/확인 영속성 통과.
- 사용자 로컬DB/운영DB에 테스트 데이터를 넣지 않았다. 모든P1 재현은 독립DB/주입 시계다.
- docs/report/의 기존 QA 스크립트는 변경하거나 실행하지 않았다. Docker 최신 이미지 재빌드·실제 서버P1 배포는 Claude 담당으로 미실행이다.

## 배포 후 최소 확인

1. 기존 계정/목표/메모/로그인 상태 보존, DB user_version2 및 새 통계 메뉴 확인.
2. 대시보드4개/더보기, 기록10개/필터/정렬/페이지 이동·reload.
3. 통계 선택 월과 이번 주 완료 집계를 기존 완료 기록과 비교.
4. 기존 P0 시작/취소·저장·복원 확인. 복귀 경계는 운영 시각/기록을 변조하지 말고 격리 테스트 결과를 사용한다.
5. 같은 볼륨·시크릿으로 재생성 후 기존 기록과 확인한 복귀 안내 상태 유지.
6. 신규 HTTP보안 제한은 이전 배포와 동일. HTTPS 적용을 이번 P1 완료로 보고하지 않는다.
