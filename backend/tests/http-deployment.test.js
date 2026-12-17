import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, PASSWORD } from './helpers.js';

const ORIGIN = 'http://s.example.test:44153';
const httpEnv = { NODE_ENV: 'production', HTTP_DEPLOYMENT: '1', APP_ORIGINS: ORIGIN, TRUST_PROXY: '' };
const sid = cookies => cookies?.find(c => c.startsWith('pomodoro-44153.sid='));

test('http deployment: plain HTTP is served with a non-Secure, port-named, HttpOnly Lax cookie', async t => {
  const f = await setup(t, { env: httpEnv });
  const boot = await f.bootstrap();
  assert.equal(boot.status, 401);
  assert.match(boot.headers['x-csrf-token'], /^[a-f0-9]{64}$/);
  const cookie = sid(boot.headers['set-cookie']);
  assert.ok(cookie, 'pomodoro-44153.sid issued');
  for (const flag of ['Path=/', 'HttpOnly', 'SameSite=Lax']) assert.ok(cookie.includes(flag));
  assert.ok(!cookie.includes('Secure') && !cookie.includes('__Host-') && !cookie.includes('Domain='));
  assert.equal(boot.headers['strict-transport-security'], undefined);
  assert.doesNotMatch(boot.headers['content-security-policy'], /upgrade-insecure-requests/);
  assert.equal(boot.headers['cross-origin-opener-policy'], undefined);
  // A forged forwarding header changes nothing: still HTTP mode, still not Secure.
  const forged = await request(f.server).get('/api/auth/me').set('X-Forwarded-Proto', 'https');
  assert.equal(forged.status, 401); assert.ok(!sid(forged.headers['set-cookie']).includes('Secure'));
});

test('http deployment: only the configured origin passes CSRF; login rotates and logout revokes', async t => {
  const f = await setup(t, { env: httpEnv });
  await f.bootstrap();
  const wrong = await f.agent.post('/api/auth/register').set('Origin', 'http://s.example.test:24153').set('X-CSRF-Token', f.token())
    .send({ username: 'HttpUser', password: PASSWORD, passwordConfirm: PASSWORD });
  assert.equal(wrong.status, 403); assert.equal(wrong.body.error.code, 'CSRF_INVALID');
  const noToken = await f.agent.post('/api/auth/register').set('Origin', ORIGIN)
    .send({ username: 'HttpUser', password: PASSWORD, passwordConfirm: PASSWORD });
  assert.equal(noToken.status, 403);
  assert.equal((await f.register('HttpUser')).status, 201);
  const before = sid((await f.agent.get('/api/auth/me')).headers['set-cookie']);
  const login = await f.login('HttpUser');
  assert.equal(login.status, 200);
  const issued = sid(login.headers['set-cookie']);
  assert.ok(issued && issued.split(';')[0] !== before?.split(';')[0], 'session regenerated on login');
  const me = await f.agent.get('/api/auth/me');
  assert.equal(me.status, 200); assert.equal(me.body.data.username, 'HttpUser');
  assert.equal((await f.send('post', '/api/goals', { title: 'HTTP 배포 확인' })).status, 201);
  const stolen = issued.split(';')[0];
  assert.equal((await f.send('post', '/api/auth/logout')).status, 204);
  const reused = await request(f.server).get('/api/goals').set('Cookie', stolen);
  assert.equal(reused.status, 401);
});

test('http deployment: default production on the same transport still refuses HTTP', async t => {
  const f = await setup(t, { env: { NODE_ENV: 'production', APP_ORIGINS: 'https://s.example.test:34153', TRUST_PROXY: '' } });
  const r = await f.agent.get('/api/auth/me').set('X-Forwarded-Proto', 'https');
  assert.equal(r.status, 400); assert.equal(r.body.error.code, 'HTTPS_REQUIRED');
  assert.equal(r.headers['cross-origin-opener-policy'], 'same-origin');
});
