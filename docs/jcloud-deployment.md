# JCloud 배포 준비 — 2026-12-18

현재 단계는 준비/읽기 전용 점검이다. 서버에 파일 복사·설치·컨테이너 생성·방화벽 변경·배포를 수행하지 않았다. 아래 서버 변경 명령은 사용자 승인 후 실행한다. docs/report/는 별도 담당 영역으로 수정하지 않는다.

## 실제 점검 결과

- 등록된 jcloud-pomodoro 별칭의 IdentityFile이 존재하지 않는 `.pe` 경로라 첫 접속 실패. 실제 `.pem` 키를 `ssh -i /home/wogus3543/.ssh/LeeJaeHyeon.pem jcloud-pomodoro`로 명시하여 읽기 전용 접속 성공. 개인 키 본문은 읽거나 출력하지 않았다. SSH 설정 파일은 변경하지 않았다.
- hostname 202212215-ljh, Ubuntu 26.04.1 LTS, x86_64, CPU 4, RAM 3903MiB, 루트 19G 중 여유 약 16G. 서버 내부 IP 10.0.4.153.
- Docker 29.10.2, Compose v5.8.1. ubuntu의 직접 Docker 소켓 접근은 거절되지만 sudo -n docker는 성공한다. 별도 그룹 변경 없이 sudo를 사용할 수 있다.
- sudo docker ps -a 출력에 컨테이너 없음. ss -ltn에서 SSH 7777 및 로컬 DNS만 수신, 80/443/3000/8080 미사용. nginx/caddy 실행 파일은 조회되지 않았다.
- Git 설치됨. 저장소에는 Git 원격이 아직 등록되지 않았다. GitHub 주소/접근 권한은 push 전에 확정해야 한다.
- 인스턴스 포트 포워딩 정보는 사용자 제공 관리 화면 기준이며 실제 외부 앱 접속은 배포 전이라 아직 확인하지 않았다.

## 포트와 현재 설정의 적합성

| 단계 | 외부 | VM | 컨테이너 |
| --- | --- | --- | --- |
| SSH | s.jedutools.io:14153 | 7777 | 해당 없음 |
| HTTP | s.jedutools.io:24153 | 80 | 향후 HTTP 프록시 |
| HTTPS | s.jedutools.io:34153 | 443 | 향후 TLS 프록시 |
| 앱 직접 확인 | s.jedutools.io:44153 | 3000 | app:3000 |
| 예비 | s.jedutools.io:54153 | 8080 | 현재 사용하지 않음 |

기본 compose.yaml은 NODE_ENV=production, HOST=0.0.0.0, PORT=3000이다. Express는 **컨테이너 내부** 모든 인터페이스 3000에서 듣지만 VM 공개는 **127.0.0.1:3000:3000**으로 제한된다. 따라서 현재 기본 설정만으로 외부 44153에 도달하지 않는다. 14153은 SSH 외부 포트로 그대로 유지한다.

Dockerfile은 Node 24.21.0 Debian 기반 이미지라 VM의 Ubuntu 버전과 Node를 맞춰 설치할 필요가 없다. x86_64 빌드는 로컬 확인되었다. VM에 Node/npm/SQLite 서버를 별도 설치하지 않는다.

## 최소 수정/준비

1. 기본 운영 보안 설정을 유지한다. compose.local.yaml은 localhost 개발 전용이고 APP_ORIGINS도 localhost여서 JCloud 외부 시연용으로 사용하지 않는다.
2. 일시적 포워딩 확인용 deploy/compose.jcloud-check.yaml을 추가했다. ports를 10.0.4.153:3000:3000 하나로 대체한다. 앱은 production을 유지하여 외부 HTTP 요청에 400 HTTPS_REQUIRED를 반환한다. 이 응답은 포워딩/Express 도달 확인이며 웹서비스 기능 검증 성공은 아니다.
3. TLS 제공 방식과 인증서 사용 권한을 확인한 후 프록시를 추가한다. 이후 앱 VM 공개는 기본 loopback 또는 프록시 전용 Docker 네트워크로 제한하고, 임시 포트 공개 override는 제거한다.
4. 별도 운영 .env.production과 신규 이름 있는 volume을 생성한다. 로컬 DB를 복사하지 않는다.

## HTTPS 선택과 제약

최종 경로는 브라우저 https://s.jedutools.io:34153 → JCloud 포워딩 → VM:443의 TLS 프록시 → app:3000이다. 단순 TCP 포워딩 자체는 TLS 종단/인증서 제공을 뜻하지 않는다.

- JCloud가 인스턴스별 TLS 종단/인증서 서비스를 제공한다면 정확한 연결 방식과 전달 헤더를 확인한다. 현재 제공 여부를 입증할 자료는 없다.
- VM에서 TLS를 처리하려면 s.jedutools.io에 유효한 인증서와 사용 권한이 필요하다. 공유 도메인의 다른 포트에서 인증서가 보인다고 개인 키를 사용할 수 있는 것은 아니다. 인증서는 포트 번호가 아닌 호스트 이름에 대해 검증된다.
- Let's Encrypt HTTP-01은 **외부 80**에서 검증한다. 24153→VM80은 그 조건을 만족하지 않는다. TLS-ALPN-01도 외부 443이 필요하므로 34153→VM443만으로 자동 발급할 수 있다고 가정하지 않는다.
- DNS-01은 도메인 TXT 레코드 또는 위임된 검증 영역 권한이 필요하다. 본인 도메인을 준비하더라도 A/CNAME만 설정하면 도메인 검증 권한 문제가 해결되는 것은 아니다. 본인 도메인의 DNS-01 발급과 갱신이 가능하면 비표준 HTTPS 포트로 제공하는 대안이 된다.
- 자체 서명은 별도 신뢰 설정 없는 외부 브라우저에서 경고가 나므로 정상 공개 HTTPS 완료로 보고하지 않는다.
- 공유 s.jedutools.io는 쿠키가 포트별로 격리되지 않는다. 앱/계정 격리와 브라우저 신뢰 측면에서도 별도 호스트 이름을 제공받는 방식이 바람직하다. 고유 호스트 제공 가능 여부를 JCloud 운영자에게 확인한다.

확인 요청: JCloud TLS 종단 제공 여부, 사용 가능한 전용 호스트 이름, 인증서 전달/갱신 방법, DNS 검증 위임 가능 여부. 결정 전 인증서 설치·프록시 서비스 추가는 진행하지 않는다.

근거: [Let's Encrypt Challenge Types](https://letsencrypt.org/docs/challenge-types/), [Express proxy 설정](https://expressjs.com/en/guide/behind-proxies/), [express-session 쿠키](https://expressjs.com/en/resources/middleware/session/).

## 운영 환경변수

| 변수 | 값/설명 |
| --- | --- |
| NODE_ENV | production (기본 Compose 고정) |
| HOST / PORT | 0.0.0.0 / 3000 (컨테이너 내부) |
| DB_PATH | /app/data/pomodoro.sqlite |
| SESSION_SECRET | 서버에서 새로 생성한 32바이트 이상 임의 시크릿. 컨테이너 재생성 때 동일 값 유지 |
| APP_ORIGINS | https://s.jedutools.io:34153 또는 최종 확정 전용 HTTPS 주소. 스킴/포트 포함, 경로/마지막 / 없음 |
| TRUST_PROXY | Express에서 실제 보이는 신뢰 프록시의 정확한 IP. 방식 확정 전에는 비워 둔다 |
| DEV_CONTAINER_HTTP | 운영에서 설정 금지 |

TLS 프록시는 Host(외부 포트 포함)를 보존하고 X-Forwarded-Proto를 실제 HTTPS에 맞춰 **덮어써야** 한다. 클라이언트 제공 값을 그대로 중계하지 않는다. TRUST_PROXY=true/1 전체 신뢰는 사용하지 않는다. VM 프록시의 loopback 접근도 Docker NAT 후 Express가 보는 주소는 bridge gateway일 수 있으므로 TRUST_PROXY=loopback을 무조건 지정하지 않는다. 전용 Docker 네트워크에서 프록시 IP를 고정하는 방법 또는 실제 관찰한 주소로 좁혀 설정한다.

운영 HTTPS 판단이 정상이어야 Secure/HttpOnly/SameSite=Lax의 __Host-pomodoro.sid 쿠키가 발급된다. 동일 Express에서 Vue와 API를 제공하므로 CORS 추가가 필요 없다. 변경 API는 정확한 APP_ORIGINS + 세션별 X-CSRF-Token을 요구하며 외부 포트 34153을 생략하면 실패한다.

## GitHub 전달 — 승인 후

1. docs/report/와 미추적 문서는 해당 작성자가 검토하여 별도 커밋한다. 비밀값·실제 계정 정보가 없는지 확인한다.
2. `git status --short`, `git diff --check` 확인. 원격 URL이 없다면 아래 placeholder를 실제 저장소 주소로 바꾼다. 원격 추가/push는 아직 수행하지 않았다.

```bash
git remote add origin <GITHUB_REPOSITORY_URL>
git push -u origin main
git rev-parse HEAD
```

.gitignore/.dockerignore는 .env, DB/WAL, 키, node_modules, 빌드 결과를 제외한다. .env.production도 제외된다. .env.example만 저장소에 둔다. TLS 인증서/개인 키는 저장소 밖 서버 경로에 보관한다. 비공개 GitHub 접근은 서버에 별도 읽기 전용 deploy key 등을 설정하며 개인 SSH 키/토큰을 URL에 넣지 않는다.

## VM 신규 운영 배포 명령 — 사용자 승인 후

다음은 배포 단계에서 사용할 명령이다. 기존 앱이 이미 있다면 먼저 상태/볼륨을 확인하고 디렉터리와 프로젝트 이름을 재사용할지 결정한다. 새 프로젝트 pomodoro-prod는 새 볼륨 pomodoro-prod_app-data를 사용한다.

```bash
ssh -i ~/.ssh/LeeJaeHyeon.pem jcloud-pomodoro
mkdir -p ~/apps
cd ~/apps
git clone <GITHUB_REPOSITORY_URL> pomodoro
cd pomodoro
git checkout <APPROVED_COMMIT_SHA>
umask 077
printf 'SESSION_SECRET=' > .env.production
openssl rand -hex 48 >> .env.production
printf '%s\n' 'APP_ORIGINS=https://s.jedutools.io:34153' 'TRUST_PROXY=' >> .env.production
sudo docker compose --env-file .env.production -p pomodoro-prod build app
```

시크릿은 파일에만 쓰고 터미널에 출력하지 않는다. 같은 파일이 이미 있으면 위 생성 명령을 다시 실행하여 덮어쓰지 않는다. 최종 TLS가 다른 호스트면 APP_ORIGINS를 수정한다. 현재 운영 환경변수의 HTTPS 주소는 최종 승인 전 후보이며 인증서가 준비됐다는 의미가 아니다.

우선 HTTP 포워딩만 확인할 경우:

```bash
sudo docker compose --env-file .env.production -p pomodoro-prod -f compose.yaml -f deploy/compose.jcloud-check.yaml up -d
sudo docker compose --env-file .env.production -p pomodoro-prod logs --tail=50 app
curl -i http://10.0.4.153:3000/api/auth/me
```

다른 컴퓨터에서:

```bash
curl --max-time 10 -i http://s.jedutools.io:44153/api/auth/me
```

예상은 HTTP 400 / HTTPS_REQUIRED. 이 단계에서는 비밀번호를 입력하지 않는다. 200 화면·로그인·세션 쿠키를 HTTP에서 확인하는 절차가 아니다. 보안 조건을 유지한 사전 네트워크 확인만 수행한다.

DB는 빈 볼륨에서 서버 시작 시 자동 생성된다. 스키마/도메인/인증 세션이 같은 DB에 생성되며 재시작/재생성 후 동일 프로젝트 이름과 시크릿·볼륨을 유지한다. 처음에는 UI 가입으로 새 운영 계정을 만든다. 로컬 test001~004나 그 DB를 복사하지 않는다. 시연 데이터가 필요하면 HTTPS 준비 후 별도 서버 환경변수로 기존 seed CLI를 실행하고 실제 비밀번호는 Git 밖에서 관리한다.

최종 TLS 프록시를 준비한 다음 임시 공개를 제거하는 앱 명령:

```bash
sudo docker compose --env-file .env.production -p pomodoro-prod -f compose.yaml up -d --force-recreate app
```

이 명령만으로 TLS가 생성되지는 않는다. 승인된 인증서/프록시 설정·정확한 TRUST_PROXY를 함께 구성해야 한다. localhost 앱 포트와 TLS 프록시 연결을 확인한 후 443 공개를 검증한다. SSH 7777/외부14153은 변경하지 않는다. ufw나 보안 그룹 변경은 기존 규칙을 점검한 뒤 필요한 웹 포트만 적용한다.

## 최종 검증

1. `curl -I https://s.jedutools.io:34153/`에서 신뢰된 인증서·HTML 응답을 확인한다. -k를 성공 판정에 사용하지 않는다. /goals와 /history 직접 접근도 200이어야 한다.
2. `curl -i https://s.jedutools.io:34153/api/auth/me`는 미인증 401, CSRF·서버 시각 헤더, Secure/HttpOnly/SameSite=Lax 쿠키를 확인한다. 인증서/시크릿/쿠키 원문은 공개 로그에 남기지 않는다.
3. 외부 브라우저에서 신규 가입/로그인→목표→시작→복원→완료→메모→재로그인을 확인한다. 실제 시간 대기를 생략한 시연이면 CLI 준비 데이터 사용 여부를 기록한다.
4. 허용 출처와 토큰 없는 변경 거절, 타인 리소스404, 보관 목표 DELETE409를 확인한다. 임의 X-Forwarded-Proto로 공개 HTTP를 우회할 수 없어야 한다.
5. 같은 프로젝트/볼륨/시크릿으로 앱 컨테이너 재생성 후 목표·메모·기존 로그인 유지 확인. `down -v`, volume prune, system prune은 실행하지 않는다.
6. healthcheck는 TCP 수신 확인이므로 healthy만으로 외부 HTTPS·로그인 성공을 판정하지 않는다. 디스크/메모리·로그를 확인하고 SHA/검증 날짜/외부 URL을 기록한다.

4GB RAM/약16GB 여유는 현재 단일 앱의 빌드/실행을 시도할 수 있는 규모다. 실제 서버 이미지 빌드와 사용량은 배포 승인 후 확인하며, 빌드 중 자원 부족 시 로컬 빌드 이미지 전달을 검토한다. 다른 서비스/컨테이너는 삭제하지 않는다.
