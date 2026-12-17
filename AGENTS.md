# 작업 규칙

- 기존 Pomodoro 소스를 재사용하지 않고 Vue 3 + JavaScript / Express 5 / SQLite로 신규 개발한다.
- docs/reference의 공식 안내문과 최신 시스템 설계, 기능/API 명세를 따른다.
- docs/design/figma-make-reference는 디자인 참고 자료이며 React 앱으로 통합하지 않는다.
- 사용자가 승인한 기능별 커밋: 기존 작업과 이후 작업을 의미 있는 기능 단위로 나눠 Git 커밋한다.
- 기능 구현 후 관련 검증을 실행하고, 결과와 제한사항을 docs/implementation-log.md 및 docs/test-results.md에 기록한 뒤 해당 기능의 파일만 명시적으로 스테이징한다.
- 초기 구성·부분 구현은 완료된 기능처럼 표현하지 않는다. 미검증/실패 상태는 커밋 메시지와 기록에 명시한다.
- 비밀번호, 세션 시크릿, .env, 키, 로컬 DB, node_modules, 빌드 결과는 커밋하지 않는다.
- 사용자 요청 없는 원격 push, JCloud 접속/배포, 기존 커밋 덮어쓰기는 하지 않는다.
- 전체 구현 이력은 약 60개 커밋을 목표로 하되, 빈 커밋이나 의미 없는 분할로 개수를 맞추지 않는다.
