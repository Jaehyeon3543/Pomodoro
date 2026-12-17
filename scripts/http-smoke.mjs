// HTTP deployment check against a running server (local Docker or JCloud).
//   node scripts/http-smoke.mjs <base-url> <state-file> [--after-recreate]
// Phase 1 creates two random accounts and data; the state file (keep it outside the
// repository, it holds session cookies) lets --after-recreate confirm that the same
// cookie and data survive a container recreation. Cookies and passwords are never printed.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const [base, stateFile, phase] = process.argv.slice(2);
if (!base || !stateFile) { console.error('usage: node scripts/http-smoke.mjs <base-url> <state-file> [--after-recreate]'); process.exit(2); }
const origin = new URL(base).origin;
const cookieName = `pomodoro-${new URL(base).port || '80'}.sid`;

function client() {
  let cookie, csrf;
  const c = {
    get cookie() { return cookie; }, set cookie(v) { cookie = v; },
    async call(method, path, body, headers = {}) {
      const response = await fetch(base + '/api' + path, {
        method, redirect: 'manual',
        headers: { Origin: origin, Accept: 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...(csrf && method !== 'GET' ? { 'X-CSRF-Token': csrf } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: body ? JSON.stringify(body) : undefined,
      });
      const set = response.headers.getSetCookie().find(v => v.startsWith(cookieName + '='));
      if (set) { cookie = set.split(';')[0]; c.lastSetCookie = set; }
      csrf = response.headers.get('x-csrf-token') || csrf;
      const text = await response.text();
      return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null };
    },
  };
  return c;
}
const step = (name, detail = '') => console.log(`ok - ${name}${detail ? ' — ' + detail : ''}`);

if (phase !== '--after-recreate') {
  for (const path of ['/', '/goals', '/history', '/focus']) {
    const r = await fetch(base + path);
    assert.equal(r.status, 200, path); assert.match(await r.text(), /<div id="app">/);
  }
  step('Vue index served for /, /goals, /history, /focus (HTTP 200)');
  const a = client(), b = client();
  const boot = await a.call('GET', '/auth/me');
  assert.equal(boot.status, 401);
  const flags = a.lastSetCookie.split(';').map(s => s.trim().toLowerCase());
  assert.ok(flags.includes('httponly') && flags.includes('samesite=lax') && flags.includes('path=/'));
  assert.ok(!flags.includes('secure') && !flags.some(f => f.startsWith('domain=')));
  assert.equal(boot.headers.get('strict-transport-security'), null);
  assert.doesNotMatch(boot.headers.get('content-security-policy') || '', /upgrade-insecure-requests/);
  step('session cookie issued', `${cookieName}; HttpOnly; SameSite=Lax; not Secure (HTTP); no HSTS/upgrade`);
  const userA = 'httpA' + randomBytes(3).toString('hex'), userB = 'httpB' + randomBytes(3).toString('hex');
  const pwA = randomBytes(18).toString('base64'), pwB = randomBytes(18).toString('base64');
  const badOrigin = await a.call('POST', '/auth/register', { username: userA, password: pwA, passwordConfirm: pwA }, { Origin: 'http://evil.example' });
  assert.equal(badOrigin.status, 403); assert.equal(badOrigin.body.error.code, 'CSRF_INVALID');
  step('foreign Origin rejected', '403 CSRF_INVALID');
  assert.equal((await a.call('POST', '/auth/register', { username: userA, password: pwA, passwordConfirm: pwA })).status, 201);
  const before = a.cookie;
  assert.equal((await a.call('POST', '/auth/login', { username: userA, password: pwA })).status, 200);
  assert.notEqual(a.cookie, before); step('register 201, login 200, session id rotated on login');
  const goal = (await a.call('POST', '/goals', { title: 'HTTP 배포 확인' })).body.data;
  const started = await a.call('POST', '/focus-sessions', { goalId: goal.id });
  assert.equal(started.status, 201);
  assert.equal((await a.call('GET', '/focus-sessions/current')).body.data.session.id, started.body.data.id);
  step('goal 201, focus session started and restored by /current');
  await b.call('GET', '/auth/me');
  await b.call('POST', '/auth/register', { username: userB, password: pwB, passwordConfirm: pwB });
  assert.equal((await b.call('POST', '/auth/login', { username: userB, password: pwB })).status, 200);
  assert.equal((await b.call('GET', `/goals/${goal.id}`)).status, 404);
  assert.equal((await b.call('PATCH', `/goals/${goal.id}`, { title: 'x' })).status, 404);
  assert.equal((await b.call('POST', `/focus-sessions/${started.body.data.id}/cancel`)).status, 404);
  assert.equal((await a.call('GET', `/goals/${goal.id}`)).body.data.title, 'HTTP 배포 확인');
  step('other user: read/update/cancel → 404, owner data unchanged');
  assert.equal((await a.call('POST', `/focus-sessions/${started.body.data.id}/cancel`)).status, 200);
  const archived = (await a.call('POST', '/goals', { title: '보관 확인' })).body.data;
  await a.call('POST', '/focus-sessions', { goalId: archived.id });
  const current = (await a.call('GET', '/focus-sessions/current')).body.data.session;
  await a.call('POST', `/focus-sessions/${current.id}/cancel`);
  assert.equal((await a.call('POST', `/goals/${archived.id}/archive`)).status, 200);
  assert.equal((await a.call('DELETE', `/goals/${archived.id}`)).status, 409);
  step('cancel 200, archived goal DELETE → 409');
  const revoked = b.cookie;
  assert.equal((await b.call('POST', '/auth/logout')).status, 204);
  b.cookie = revoked;
  assert.equal((await b.call('GET', '/goals')).status, 401);
  step('logout 204, old cookie afterwards → 401');
  writeFileSync(stateFile, JSON.stringify({ base, cookie: a.cookie, goalId: goal.id }), { mode: 0o600 });
  console.log('HTTP smoke phase 1 PASS');
} else {
  const state = JSON.parse(readFileSync(stateFile, 'utf8'));
  assert.equal(state.base, base);
  const a = client(); a.cookie = state.cookie;
  const me = await a.call('GET', '/auth/me');
  assert.equal(me.status, 200);
  assert.equal((await a.call('GET', `/goals/${state.goalId}`)).body.data.title, 'HTTP 배포 확인');
  const history = (await a.call('GET', `/focus-sessions?goalId=${state.goalId}`)).body.data;
  assert.equal(history[0].status, 'CANCELLED');
  step('after recreation: same cookie authenticated, goal and session history present');
  console.log('HTTP smoke after-recreate PASS');
}
