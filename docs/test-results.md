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
