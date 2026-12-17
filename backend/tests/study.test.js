import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, PASSWORD, ORIGIN } from './helpers.js';
const MINUTE = 60000;
async function learner(t) { const f = await setup(t); await f.bootstrap(); await f.register(); await f.login(); return f; }
async function goal(f) { const r = await f.send('post', '/api/goals', { title: '  자료구조  ' }); assert.equal(r.status, 201); return r.body.data.id; }
async function start(f, goalId) { const r = await f.send('post', '/api/focus-sessions', { goalId }); assert.equal(r.status, 201); return r.body.data.id; }

test('P0 core: goal → explicit completion → note → re-login/context, archive and reactivate', async t => {
  const f = await learner(t), g = await goal(f);
  assert.equal((await f.send('post', '/api/goals', { title: '자료구조' })).status, 201);
  assert.equal((await f.agent.get('/api/summary')).body.data.completedSessionCount, 0);
  assert.equal((await f.agent.get(`/api/goals/${g}/context`)).body.data.latestCompletedSession, null);
  assert.equal((await f.send('patch', `/api/goals/${g}`, { title: 'DB 복습' })).body.data.title, 'DB 복습');
  const s = await start(f, g);
  assert.equal((await f.send('delete', `/api/goals/${g}`)).status, 409);
  f.advance(25 * MINUTE);
  assert.equal((await f.send('post', `/api/focus-sessions/${s}/complete`)).body.data.status, 'COMPLETED');
  assert.equal((await f.send('put', `/api/focus-sessions/${s}/note`, { content: '  다음 문제 풀기  ' })).body.data.note.content, '다음 문제 풀기');
  await f.send('post', '/api/auth/logout'); await f.bootstrap(); await f.login();
  assert.equal((await f.agent.get(`/api/goals/${g}/context`)).body.data.latestCompletedSession.note.content, '다음 문제 풀기');
  assert.equal((await f.agent.get('/api/summary')).body.data.completedSessionCount, 1);
  assert.equal((await f.send('delete', `/api/goals/${g}`)).body.data.result, 'ARCHIVED');
  assert.equal((await f.send('delete', `/api/goals/${g}`)).body.error.code, 'STATE_CONFLICT');
  assert.equal((await f.send('patch', `/api/goals/${g}`, { title: 'changed' })).status, 409);
  assert.equal((await f.send('post', '/api/focus-sessions', { goalId: g })).status, 409);
  assert.equal((await f.send('put', `/api/focus-sessions/${s}/note`, { content: '' })).status, 409);
  assert.equal((await f.agent.get(`/api/focus-sessions/${s}/note`)).body.data.note.content, '다음 문제 풀기');
  assert.equal((await f.send('post', `/api/goals/${g}/reactivate`)).status, 200);
  assert.equal((await f.send('post', `/api/goals/${g}/reactivate`)).status, 409);
  const unused = await goal(f);
  assert.equal((await f.send('delete', `/api/goals/${unused}`)).body.data.result, 'DELETED');
});

test('P0 boundaries: 25m-1ms, 25m, 55m-1ms, 55m, GET effective expiry without domain write', async t => {
  const f = await learner(t), g = await goal(f);
  let s = await start(f, g);
  f.advance(25 * MINUTE - 1);
  assert.equal((await f.send('post', `/api/focus-sessions/${s}/complete`)).body.error.code, 'TOO_EARLY');
  f.advance(1); assert.equal((await f.send('post', `/api/focus-sessions/${s}/complete`)).status, 200);
  assert.equal((await f.send('post', `/api/focus-sessions/${s}/complete`)).body.error.code, 'STATE_CONFLICT');
  s = await start(f, g); f.advance(55 * MINUTE - 1);
  assert.equal((await f.send('post', `/api/focus-sessions/${s}/complete`)).status, 200);
  s = await start(f, g); f.advance(55 * MINUTE);
  assert.equal((await f.agent.get('/api/focus-sessions/current')).body.data.session, null);
  assert.equal((await f.agent.get(`/api/focus-sessions/${s}`)).body.data.status, 'EXPIRED');
  assert.equal(f.db.prepare('SELECT status FROM focus_sessions WHERE id=?').get(s).status, 'IN_PROGRESS');
  assert.equal((await f.send('post', `/api/focus-sessions/${s}/complete`)).body.error.code, 'SESSION_EXPIRED');
  assert.equal(f.db.prepare('SELECT status FROM focus_sessions WHERE id=?').get(s).status, 'EXPIRED');
  s = await start(f, g); assert.equal((await f.send('post', `/api/focus-sessions/${s}/cancel`)).body.data.status, 'CANCELLED');
  assert.equal((await f.agent.get('/api/summary')).body.data.completedSessionCount, 2);
});

test('P0 ownership and validation: foreign goals, sessions and notes are hidden', async t => {
  const f = await learner(t), g = await goal(f), s = await start(f, g);
  const other = request.agent(f.server);
  let r = await other.get('/api/auth/me'), token = r.headers['x-csrf-token'];
  await other.post('/api/auth/register').set('Origin', ORIGIN).set('X-CSRF-Token', token).send({ username: 'Other', password: PASSWORD, passwordConfirm: PASSWORD });
  r = await other.post('/api/auth/login').set('Origin', ORIGIN).set('X-CSRF-Token', token).send({ username: 'Other', password: PASSWORD }); token = r.headers['x-csrf-token'];
  for (const path of [`/api/goals/${g}`, `/api/goals/${g}/context`, `/api/focus-sessions/${s}`, `/api/focus-sessions/${s}/note`, `/api/focus-sessions?goalId=${g}`]) assert.equal((await other.get(path)).status, 404);
  assert.equal((await other.post(`/api/focus-sessions/${s}/cancel`).set('Origin', ORIGIN).set('X-CSRF-Token', token)).status, 404);
  assert.equal((await request(f.server).get('/api/goals')).status, 401);
  for (const title of ['', 'a'.repeat(101)]) assert.equal((await f.send('post', '/api/goals', { title })).status, 400);
  assert.equal((await f.agent.get('/api/goals?status=BOGUS')).status, 400);
  assert.equal((await f.agent.get('/api/focus-sessions?limit[]=1')).status, 400);
});

test('P0 notes: latest only, Unicode boundaries, empty deletion, no fallback, KST', async t => {
  const f = await learner(t), g = await goal(f);
  f.at(Date.parse('2026-12-17T14:40:00Z'));
  const s = await start(f, g); f.advance(25 * MINUTE);
  await f.send('post', `/api/focus-sessions/${s}/complete`);
  assert.equal((await f.agent.get('/api/summary')).body.data.lastCompletedDateKst, '2026-12-18');
  for (const content of ['a\nb', 'x\r', '🔒'.repeat(201)]) assert.equal((await f.send('put', `/api/focus-sessions/${s}/note`, { content })).status, 400);
  assert.equal((await f.send('put', `/api/focus-sessions/${s}/note`, { content: '🔒'.repeat(200) })).status, 200);
  assert.equal((await f.send('put', `/api/focus-sessions/${s}/note`, { content: ' ' })).body.data.note, null);
  await f.send('put', `/api/focus-sessions/${s}/note`, { content: 'past' });
  const latest = await start(f, g); f.advance(25 * MINUTE); await f.send('post', `/api/focus-sessions/${latest}/complete`);
  assert.equal((await f.agent.get(`/api/goals/${g}/context`)).body.data.latestCompletedSession.note, null);
  assert.equal((await f.send('put', `/api/focus-sessions/${s}/note`, { content: 'old' })).status, 409);
  f.db.exec("CREATE TRIGGER fail_note BEFORE INSERT ON notes BEGIN SELECT RAISE(ABORT,'test'); END");
  assert.equal((await f.send('put', `/api/focus-sessions/${latest}/note`, { content: 'fail' })).status, 500);
  assert.equal((await f.agent.get(`/api/focus-sessions/${latest}`)).body.data.status, 'COMPLETED');
});

test('P0 concurrency and rollback: start, complete, archive compete atomically', async t => {
  const f = await learner(t), g = await goal(f);
  let results = await Promise.all([f.send('post', '/api/focus-sessions', { goalId: g }), f.send('post', '/api/focus-sessions', { goalId: g })]);
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
  const s = results.find(r => r.status === 201).body.data.id; f.advance(25 * MINUTE);
  results = await Promise.all([f.send('post', `/api/focus-sessions/${s}/complete`), f.send('post', `/api/focus-sessions/${s}/complete`)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  results = await Promise.all([f.send('post', `/api/goals/${g}/archive`), f.send('post', '/api/focus-sessions', { goalId: g })]);
  assert.equal(results.filter(r => r.status === 409).length, 1);
  const g2 = await goal(f);
  const active = (await f.agent.get('/api/focus-sessions/current')).body.data.session;
  if(active) await f.send('post', `/api/focus-sessions/${active.id}/cancel`);
  const old = await start(f, g2); f.advance(55 * MINUTE);
  f.db.exec("CREATE TRIGGER fail_start BEFORE INSERT ON focus_sessions BEGIN SELECT RAISE(ABORT,'test'); END");
  assert.equal((await f.send('post', '/api/focus-sessions', { goalId: g2 })).status, 500);
  assert.equal(f.db.prepare('SELECT status FROM focus_sessions WHERE id=?').get(old).status, 'IN_PROGRESS');
  f.db.exec('DROP TRIGGER fail_start'); await start(f, g2);
  assert.equal(f.db.prepare('SELECT status FROM focus_sessions WHERE id=?').get(old).status, 'EXPIRED');
});


test('QA-01: archived goal without history rejects DELETE until reactivated', async t => {
  const f = await learner(t), g = await goal(f);
  assert.equal((await f.send('post', `/api/goals/${g}/archive`)).status, 200);
  const rejected = await f.send('delete', `/api/goals/${g}`);
  assert.equal(rejected.status, 409);
  assert.equal(rejected.body.error.code, 'STATE_CONFLICT');
  assert.equal((await f.agent.get(`/api/goals/${g}`)).body.data.status, 'ARCHIVED');
  assert.equal((await f.send('post', `/api/goals/${g}/reactivate`)).status, 200);
  assert.equal((await f.send('delete', `/api/goals/${g}`)).body.data.result, 'DELETED');
});
