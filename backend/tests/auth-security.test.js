import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { setup, PASSWORD } from './helpers.js';

const prod = { NODE_ENV: 'production', APP_ORIGINS: 'https://study.example.test', TRUST_PROXY: 'loopback' };

test('security: production rejects plain HTTP and emits Secure Host cookie through trusted HTTPS proxy', async t => {
  const f = await setup(t, { env: prod });
  const insecure = await f.agent.get('/api/auth/me');
  assert.equal(insecure.status, 400); assert.equal(insecure.body.error.code, 'HTTPS_REQUIRED');
  assert.equal(insecure.headers['set-cookie'], undefined);
  const boot = await f.agent.get('/api/auth/me').set('X-Forwarded-Proto', 'https');
  assert.equal(boot.status, 401);
  const cookie = boot.headers['set-cookie'][0];
  assert.ok(cookie.startsWith('__Host-pomodoro.sid='));
  for (const flag of ['Path=/', 'HttpOnly', 'Secure', 'SameSite=Lax']) assert.ok(cookie.includes(flag));
  assert.ok(!cookie.includes('Domain='));
  assert.ok(boot.headers['strict-transport-security']);
});

test('security: untrusted forwarding headers cannot enable production authentication', async t => {
  const f = await setup(t, { env: { ...prod, TRUST_PROXY: '' } });
  const r = await f.agent.get('/api/auth/me').set('X-Forwarded-Proto', 'https');
  assert.equal(r.status, 400); assert.equal(r.headers['set-cookie'], undefined);
});

test('security: cache, content and framing headers protect authentication responses', async t => {
  const f = await setup(t); const r = await f.bootstrap();
  assert.equal(r.headers['cache-control'], 'no-store');
  assert.equal(r.headers['x-content-type-options'], 'nosniff');
  assert.match(r.headers['content-security-policy'], /script-src 'self'/);
  assert.match(r.headers['content-security-policy'], /frame-ancestors 'none'/);
  assert.equal(r.headers['x-powered-by'], undefined);
  assert.equal(r.headers['access-control-allow-origin'], undefined);
  assert.equal(r.headers['x-server-time'], new Date(f.time()).toISOString());
  assert.ok(!r.headers['set-cookie'][0].includes('Secure'));
});

test('security: complete production login returns secure cookie and capped TTL', async t => {
  const f = await setup(t, { env: prod });
  const boot = await request(f.server).get('/api/auth/me').set('X-Forwarded-Proto', 'https');
  const cookie = boot.headers['set-cookie'][0].split(';')[0];
  const csrf = boot.headers['x-csrf-token'];
  const send = (path, body) => request(f.server).post(path).set('X-Forwarded-Proto', 'https')
    .set('Cookie', cookie).set('Origin', prod.APP_ORIGINS).set('X-CSRF-Token', csrf).send(body);
  assert.equal((await send('/api/auth/register', { username: 'Learner', password: PASSWORD, passwordConfirm: PASSWORD })).status, 201);
  const login = await send('/api/auth/login', { username: 'Learner', password: PASSWORD });
  assert.equal(login.status, 200); assert.match(login.headers['set-cookie'][0], /Secure/);
  const sessionCookie = login.headers['set-cookie'][0].split(';')[0];
  let lastResponse;
  for (const days of [6, 6, 1]) {
    f.advance(days * 86400000);
    const r = await request(f.server).get('/api/auth/me').set('X-Forwarded-Proto', 'https').set('Cookie', sessionCookie);
    assert.equal(r.status, 200);
    lastResponse = r;
  }
  const expires = /Expires=([^;]+)/.exec(lastResponse.headers['set-cookie'][0])[1];
  assert.ok(Math.abs(new Date(expires).getTime() - Date.now() - 86400000) < 5000);
  const row = f.db.prepare("SELECT absolute_expires,last_seen FROM auth_sessions WHERE json_extract(data,'$.userId')=1").get();
  assert.equal(row.absolute_expires - row.last_seen, 86400000);
});

test('persistence: account and signed login survive app and DB recreation with same secret', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'pomodoro-auth-'));
  const dbPath = join(dir, 'persistent.sqlite');
  const first = await setup(t, { dbPath });
  await first.bootstrap(); await first.register();
  const cookie = (await first.login()).headers['set-cookie'][0].split(';')[0];
  await first.close();
  const second = await setup(t, { dbPath });
  try {
    const r = await request(second.server).get('/api/auth/me').set('Cookie', cookie);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.data, { id: 1, username: 'Learner' });
    const logout = await request(second.server).post('/api/auth/logout').set('Cookie', cookie)
      .set('Origin', second.config.origins[0]).set('X-CSRF-Token', r.headers['x-csrf-token']);
    assert.equal(logout.status, 204);
    assert.equal((await request(second.server).get('/api/auth/me').set('Cookie', cookie)).status, 401);
  } finally { await second.close(); rmSync(dir, { recursive: true, force: true }); }
});
