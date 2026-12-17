import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, PASSWORD, ORIGIN } from './helpers.js';
import { DAY } from '../src/middleware/session-store.js';

const sid = r => r.headers['set-cookie']?.find(c => c.startsWith('pomodoro.sid='))?.split(';')[0];

test('HTTP auth: 4 API contracts, session rotation, logout, and replay rejection', async t => {
  const f = await setup(t);
  const bootstrap = await f.bootstrap();
  assert.equal(bootstrap.status, 401);
  assert.equal(bootstrap.body.error.code, 'UNAUTHENTICATED');
  assert.match(f.token(), /^[a-f0-9]{64}$/);
  const preLoginCookie = sid(bootstrap);
  const register = await f.register();
  assert.equal(register.status, 201);
  assert.deepEqual(register.body, { data: { id: 1, username: 'Learner' } });
  assert.equal((await f.bootstrap()).status, 401); // Registration does not log in.
  const login = await f.login('LEARNER');
  assert.equal(login.status, 200);
  assert.deepEqual(login.body, { data: { user: { id: 1, username: 'Learner' } } });
  const loggedInCookie = sid(login);
  assert.ok(loggedInCookie); assert.notEqual(loggedInCookie, preLoginCookie);
  assert.match(login.headers['set-cookie'][0], /HttpOnly/);
  assert.match(login.headers['set-cookie'][0], /SameSite=Lax/);
  assert.equal((await f.agent.get('/api/auth/me')).status, 200);
  assert.equal((await request(f.server).get('/api/auth/me').set('Cookie', preLoginCookie)).status, 401);
  const logout = await f.send('post', '/api/auth/logout');
  assert.equal(logout.status, 204); assert.equal(logout.text, '');
  assert.equal((await request(f.server).get('/api/auth/me').set('Cookie', loggedInCookie)).status, 401);
  assert.equal((await f.send('post', '/api/auth/logout')).status, 401);
});

test('HTTP auth: mutations require both CSRF token and exact allowed Origin', async t => {
  const f = await setup(t); await f.bootstrap();
  const body = { username: 'Learner', password: PASSWORD, passwordConfirm: PASSWORD };
  for (const [origin, token] of [[ORIGIN, ''], ['', f.token()], ['https://evil.test', f.token()], [ORIGIN, '0'.repeat(64)]]) {
    const r = await f.agent.post('/api/auth/register').set('Origin', origin).set('X-CSRF-Token', token).send(body);
    assert.equal(r.status, 403); assert.equal(r.body.error.code, 'CSRF_INVALID');
  }
  const crossSite = await f.agent.post('/api/auth/register').set('Origin', ORIGIN).set('X-CSRF-Token', f.token()).set('Sec-Fetch-Site', 'cross-site').send(body);
  assert.equal(crossSite.status, 403);
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM users').get().n, 0);
  assert.equal((await f.register()).status, 201);
});

test('HTTP auth: a different browser token cannot authenticate a mutation', async t => {
  const f = await setup(t); await f.bootstrap();
  const other = request.agent(f.server);
  await other.get('/api/auth/me');
  const r = await other.post('/api/auth/register').set('Origin', ORIGIN).set('X-CSRF-Token', f.token())
    .send({ username: 'Other', password: PASSWORD, passwordConfirm: PASSWORD });
  assert.equal(r.status, 403);
});

test('HTTP auth: 11 wrong logins do not lock or delay subsequent valid login', async t => {
  const f = await setup(t); await f.bootstrap(); await f.register();
  for (let i = 0; i < 11; i++) {
    const r = await f.send('post', '/api/auth/login', { username: 'Learner', password: 'a-wrong-password' });
    assert.equal(r.status, 401); assert.equal(r.body.error.code, 'INVALID_CREDENTIALS');
  }
  assert.equal((await f.login()).status, 200);
});

test('HTTP auth: idle seven-day limit is enforced server-side even with replayed cookie', async t => {
  const f = await setup(t); await f.bootstrap(); await f.register();
  const cookie = sid(await f.login());
  f.advance(7 * DAY);
  assert.equal((await request(f.server).get('/api/auth/me').set('Cookie', cookie)).status, 401);
});

test('HTTP auth: active session expires exactly 14 days after login', async t => {
  const f = await setup(t); await f.bootstrap(); await f.register();
  const loginAt = f.time(), cookie = sid(await f.login());
  for (const day of [6, 12, 13]) {
    f.at(loginAt + day * DAY);
    assert.equal((await request(f.server).get('/api/auth/me').set('Cookie', cookie)).status, 200);
  }
  f.at(loginAt + 14 * DAY - 1);
  assert.equal((await request(f.server).get('/api/auth/me').set('Cookie', cookie)).status, 200);
  f.at(loginAt + 14 * DAY);
  assert.equal((await request(f.server).get('/api/auth/me').set('Cookie', cookie)).status, 401);
});

test('HTTP auth: invalid JSON, unknown fields and oversized body use error envelope', async t => {
  const f = await setup(t); await f.bootstrap();
  const malformed = await f.agent.post('/api/auth/register').set('Content-Type', 'application/json').send('{');
  assert.equal(malformed.status, 400); assert.equal(malformed.body.error.code, 'VALIDATION_ERROR');
  const tooLarge = await f.send('post', '/api/auth/register', { username: 'a'.repeat(20000) });
  assert.equal(tooLarge.status, 400);
  const extra = await f.send('post', '/api/auth/register', { username: 'Learner', password: PASSWORD, passwordConfirm: PASSWORD, userId: 9 });
  assert.equal(extra.status, 400);
  assert.equal((await f.agent.get('/api/no-such-route')).status, 404);
});

test('HTTP auth: internal DB errors do not expose SQL or password and do not create account', async t => {
  const f = await setup(t); await f.bootstrap();
  f.db.exec("CREATE TRIGGER fail_user BEFORE INSERT ON users BEGIN SELECT RAISE(ABORT,'sensitive-db-detail'); END");
  const r = await f.register();
  assert.equal(r.status, 500);
  assert.deepEqual(r.body, { error: { code: 'INTERNAL_ERROR', message: '서버에서 요청을 처리하지 못했습니다.' } });
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM users').get().n, 0);
});

test('HTTP auth: failed session persistence never reports successful login', async t => {
  const f = await setup(t); await f.bootstrap(); await f.register();
  f.db.exec("CREATE TRIGGER fail_auth BEFORE INSERT ON auth_sessions BEGIN SELECT RAISE(ABORT,'session-storage-failure'); END");
  const r = await f.login();
  assert.equal(r.status, 500); assert.equal(r.body.error.code, 'INTERNAL_ERROR');
  assert.equal(r.headers['x-csrf-token'], undefined);
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM auth_sessions').get().n, 0);
  f.db.exec('DROP TRIGGER fail_auth');
  assert.equal((await f.bootstrap()).status, 401);
});

test('HTTP auth: login rotates CSRF token and old token cannot log out the new session', async t => {
  const f = await setup(t); await f.bootstrap(); await f.register();
  const old = f.token(); await f.login();
  assert.notEqual(old, f.token());
  const r = await f.agent.post('/api/auth/logout').set('Origin', ORIGIN).set('X-CSRF-Token', old);
  assert.equal(r.status, 403);
  assert.equal((await f.agent.get('/api/auth/me')).status, 200);
});

test('QA-02: anonymous bootstrap reuses cookies and sweep removes 25 abandoned sessions', async t => {
  const f = await setup(t);
  for (let i = 0; i < 25; i++) assert.equal((await request(f.server).get('/api/auth/me')).status, 401);
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM auth_sessions').get().n, 25);
  await f.bootstrap(); await f.bootstrap();
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM auth_sessions').get().n, 26);
  f.advance(7 * DAY);
  assert.equal(f.store.pruneExpired(), 26);
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM auth_sessions').get().n, 0);
  assert.equal((await f.bootstrap()).status, 401);
  assert.equal((await f.register()).status, 201);
  assert.equal((await f.login()).status, 200);
});
