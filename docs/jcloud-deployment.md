# JCloud 배포 계획 — HTTP 우선 (2026-12-18 갱신)

**사용자 최신 결정: HTTP로 먼저 배포하고, HTTPS는 가능 여부를 조사한 뒤 적용한다.** 이 문서는 처음 HTTPS 우선 검토 때 작성되었고, 이번에 HTTP 우선 방향으로 갱신했다. 아래 서버 변경 명령은 사용자 승인 후에만 실행한다. 실제 실행 결과는 docs/test-results.md에 따로 기록한다.

배포 담당은 Codex에서 Claude Code로 인계되었다(2026-12-18).

## 1. 서버와 포트 (읽기 전용 점검, 2026-12-18 Codex)

- **인스턴스:** 202212215-ljh. Ubuntu 26.04.1 LTS, x86_64, 4 vCPU, RAM 3903MiB, 루트 디스크 여유 약 16GB, 내부 IP 10.0.4.153.
- **Docker:** Docker 29.10.2, Compose v5.8.1.
  - ubuntu 사용자가 직접 Docker 소켓에 접근하면 거절되고, `sudo -n docker`는 성공한다.
  - 점검 당시 컨테이너는 없었다.
  - 수신 중인 포트는 SSH 7777과 로컬 DNS뿐이고, 80/443/3000/8080은 쓰이지 않았다.
  - UFW는 inactive였고, nginx·caddy는 없었으며, git은 설치되어 있었다.
- **SSH:**
  - 등록된 별칭의 IdentityFile이 존재하지 않는 `.pe` 경로라서 `-i ~/.ssh/LeeJaeHyeon.pem -o IdentitiesOnly=yes`를 명시해야 접속된다.
  - SSH 설정 파일과 개인 키는 수정·출력·커밋하지 않는다.
- 배포 직전에 위 상태를 다시 확인한다. 다른 서비스가 생겼다면 임의로 중지하거나 삭제하지 않는다.

| 외부 (s.jedutools.io) | VM | 용도 |
| --- | --- | --- |
| 14153 | 7777 | SSH (변경 금지) |
| 24153 | 80 | HTTP (사용 안 함) |
| 34153 | 443 | HTTPS 후보 |
| **44153** | **3000** | **앱 — HTTP 배포 주소 `http://s.jedutools.io:44153`** |
| 54153 | 8080 | 예비 |

JCloud 포트 포워딩과 Docker 포트 공개는 별개다. 경로는 외부 44153 → VM 10.0.4.153:3000 → 컨테이너 3000이다.

## 2. HTTP 배포 모드 (구현)

기본 production은 HTTPS Origin, `__Host-` + Secure 쿠키, HTTP 요청 400 `HTTPS_REQUIRED`를 강제한다. 그래서 그대로는 외부 HTTP에서 동작하지 않는다. 이 기본값은 바꾸지 않고, **명시적으로 켜는 `HTTP_DEPLOYMENT=1`** 을 추가했다.

| 항목 | `HTTP_DEPLOYMENT=1` (deploy/compose.http.yaml) | 기본 production |
| --- | --- | --- |
| 허용 조건 | `NODE_ENV=production`에서만. development·test나 `DEV_CONTAINER_HTTP`와 함께 쓰면 시작 실패 | — |
| Origin | `http:` 정확한 Origin **1개만** (`APP_ORIGINS=http://s.jedutools.io:44153`). 경로·여러 개·https면 시작 실패 | https Origin만 |
| 프록시 신뢰 | `TRUST_PROXY`를 지정하면 시작 실패. `X-Forwarded-Proto`를 조작해도 보안 모드가 바뀌지 않음 | 지정한 IP만 신뢰 |
| HTTPS 강제 | 없음 | HTTP면 400 `HTTPS_REQUIRED` |
| 쿠키 | `pomodoro-44153.sid`(공개 포트 기반 이름), HttpOnly, SameSite=Lax, Path=/, **Secure 아님**, Domain 없음 | `__Host-pomodoro.sid`, Secure |
| 보안 헤더 | HSTS 없음, CSP `upgrade-insecure-requests` 없음, COOP 없음(HTTP Origin에서는 브라우저가 무시하고 콘솔 오류를 남김). 나머지 CSP·nosniff·frame-ancestors는 유지 | 전부 적용 |
| 유지 | CSRF 동기화 토큰 + Origin 정확 일치, 로그인 시 세션 재발급, 로그아웃 시 폐기, 7일 유휴·14일 절대 만료, Argon2id, 소유권 404, 업무 규칙 | 동일 |

**쿠키 이름을 포트로 정한 이유:** 쿠키는 포트별로 격리되지 않는다. 그래서 `s.jedutools.io`의 다른 포트에 있는 앱이 같은 `pomodoro.sid` 이름을 쓰면 서로 덮어쓴다. 이름이 달라도 브라우저는 같은 호스트의 모든 포트로 쿠키를 보내므로, **다른 포트의 앱 서버가 이 쿠키를 받을 수 있다**. 이 위험은 공유 호스트 HTTP 배포의 한계로 기록한다.

**HTTP 보안 제한:** 비밀번호, 세션 쿠키, 학습 데이터가 암호화되지 않은 채 전송된다. 같은 네트워크에서 도청하거나 중간에서 변조할 수 있다. 시연 계정에는 다른 곳에서 쓰지 않는 비밀번호를 사용한다. Notification API는 비보안 컨텍스트에서 권한이 거부될 수 있다. 이때 탭 제목, 완료 기한 표시, 알림음은 그대로 동작하도록 구현되어 있다(로컬 비보안 컨텍스트에서 확인, §5).

## 3. GitHub 전달 — 승인 후

- 원격: `origin = https://github.com/Jaehyeon3543/Pomodoro.git`. 공개 여부와 서버의 clone 방식은 사용자와 확정한다.
- 공개 저장소이면 HTTPS로 익명 clone한다. 비공개이면 서버 전용 읽기 전용 deploy key를 쓴다. 토큰을 URL에 넣거나 개인 키를 서버에 복사하지 않는다.
- push 전에 다음을 확인한다.
  - `git status --short`, `git diff --check`.
  - 비밀값, 실제 계정 정보, `.env*`, DB, 키가 커밋에 없는지 확인한다(`.gitignore`가 `.env.*`, `*.sqlite*`, `*.pem`, `*.key`를 제외한다).
  - 배포할 SHA를 기록한다.

## 4. VM HTTP 배포 명령 — 승인 후

```bash
# 이 컴퓨터에서
ssh -o IdentitiesOnly=yes -i ~/.ssh/LeeJaeHyeon.pem jcloud-pomodoro

# VM에서: 사전 확인 (읽기 전용)
sudo -n docker ps -a; ss -ltn; df -h /; free -m

mkdir -p ~/apps && cd ~/apps
git clone https://github.com/Jaehyeon3543/Pomodoro.git pomodoro    # 접근 방식 확정 후
cd pomodoro && git checkout <APPROVED_SHA>

# 서버 전용 환경 파일: 시크릿은 출력하지 않고, 이미 있으면 다시 만들지 않는다
umask 077
test -e .env.production || {
  printf 'SESSION_SECRET=%s\n' "$(openssl rand -hex 48)"
  printf '%s\n' 'APP_ORIGINS=http://s.jedutools.io:44153' 'HTTP_PUBLISH_IP=10.0.4.153' 'TRUST_PROXY='
} > .env.production

C="sudo docker compose -p pomodoro-prod --env-file .env.production -f compose.yaml -f deploy/compose.http.yaml"
$C config --quiet
$C up -d --build
$C ps; $C logs --tail=50 app
curl -s -o /dev/null -w '%{http_code}\n' http://10.0.4.153:3000/
```

- DB는 새 이름 있는 볼륨 `pomodoro-prod_app-data`에 서버 시작 시 자동으로 만들어진다. 로컬 `data/`와 test DB는 복사하지 않는다.
- 시연 계정은 UI에서 가입한다. 시드 CLI는 필요할 때만, Git 밖의 환경변수로 실행한다.
- 컨테이너 재생성: `$C up -d --force-recreate`. 같은 프로젝트·볼륨·`.env.production`을 사용한다.
- **금지:** `down -v`, `volume prune`, `system prune`, 다른 컨테이너 중지·삭제, SSH 7777/14153 변경.
- **되돌리기:** `$C down`. 볼륨은 남는다.

## 5. 검증

**로컬(완료, 2026-12-18):**
- 같은 Compose 조합(`compose.yaml` + `deploy/compose.http.yaml`)을 Docker로 실행했다. 공개 주소는 127.0.0.1:3917이었다.
- `scripts/http-smoke.mjs` 1단계, 재생성 후 단계, 비보안 컨텍스트(`http://pomodoro.test:3917`) Chromium 화면 흐름이 모두 통과했다. 상세 결과는 docs/test-results.md에 있다.

**외부(배포 후):**
1. 다른 컴퓨터에서 `node scripts/http-smoke.mjs http://s.jedutools.io:44153 <저장소 밖 상태 파일>`을 실행한다. 확인 항목은 다음과 같다.
   - 정적 화면 4개 경로
   - 쿠키 속성
   - 다른 Origin의 요청이 403으로 거절되는지
   - 가입·로그인·세션 재발급
   - 목표·집중·복원
   - 타인 리소스 접근 404와 데이터 불변
   - 보관된 목표 DELETE 409
   - 로그아웃 후 이전 쿠키 401
2. 외부 브라우저에서 다음 화면 흐름을 확인한다.
   - 직접 URL 접속과 새로고침
   - 가입 후 자동 로그인
   - 목표 생성·수정·삭제·보관·재활성화
   - 집중 시작 후 새로고침 복원
   - 25분 뒤 명시적 완료, 메모 작성, 재로그인 시 복귀
   - 탭 제목과 완료 기한 표시
   - 취소 사유와 재접속 안내
3. `$C up -d --force-recreate` 후 `node scripts/http-smoke.mjs ... --after-recreate`로 같은 쿠키와 데이터가 유지되는지 확인하고, 브라우저에서 메모가 남아 있는지 확인한다.
4. healthcheck는 TCP 수신만 확인한다. 그래서 healthy 상태만으로 정상이라고 판정하지 않는다. SHA, 날짜, 외부 URL, 실행 명령, 결과를 기록하고, 쿠키·비밀번호 원문은 남기지 않는다.

## 6. HTTPS 가능 여부 (조사 대상, 미적용)

- JCloud의 TCP 포워딩이 TLS 종단이나 인증서 제공을 뜻하지는 않는다.
- 공유 도메인 `s.jedutools.io` 인증서와 개인 키를 쓸 권한은 확인되지 않았다.
- Let's Encrypt HTTP-01은 외부 80, TLS-ALPN-01은 외부 443에서 검증한다. 따라서 24153→80이나 34153→443 포워딩만으로는 자동 발급 조건을 충족하지 않는다.
- DNS-01은 TXT 레코드 권한이 있는 전용 도메인이 필요하다. 가능하다면 `https://<전용도메인>:34153` → VM 443 TLS 프록시 → app:3000 구조가 된다. 이 경우 `HTTP_DEPLOYMENT`를 제거하고, `APP_ORIGINS`(https), `TRUST_PROXY`(실제 프록시 IP, Docker 게이트웨이 확인), 앱 포트의 loopback 공개를 함께 바꿔야 한다. 그러면 쿠키는 자동으로 `__Host-` + Secure로 돌아간다.
- 자체 서명 인증서는 일반 외부 브라우저에서 정상 HTTPS로 보고하지 않는다.
- JCloud 운영자에게 확인할 것: TLS 종단 제공 여부, 전용 호스트명, 인증서 전달 방법, DNS 검증 위임 가능 여부.

근거: [Let's Encrypt Challenge Types](https://letsencrypt.org/docs/challenge-types/), [Express behind proxies](https://expressjs.com/en/guide/behind-proxies/), [express-session cookie](https://expressjs.com/en/resources/middleware/session/), [MDN Secure contexts](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts).

`deploy/compose.jcloud-check.yaml`은 HTTPS 우선 검토 때 만든 포트 도달 확인 전용 파일이다. production을 유지하므로 HTTP 요청에 400을 돌려준다. HTTP 배포에는 `deploy/compose.http.yaml`을 사용한다.
