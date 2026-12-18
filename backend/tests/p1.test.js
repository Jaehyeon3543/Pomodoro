import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { setup } from './helpers.js';
import { SCHEMA_VERSION } from '../src/db/migrate.js';
import { openDatabase } from '../src/db/index.js';
import { kstDate, weekStart } from '../src/services/calendar.js';
async function learner(t) {
  const f = await setup(t); await f.bootstrap(); await f.register(); await f.login();
  const g = (await f.send('post', '/api/goals', { title: 'P1 test' })).body.data.id;
  return { ...f, goal: g };
}
function completed(f, end, uid = 1) {
  return Number(f.db.prepare("INSERT INTO focus_sessions(user_id,goal_id,status,started_at,ended_at) VALUES (?,?,'COMPLETED',?,?)").run(uid, f.goal, end - 1500000, end).lastInsertRowid);
}
test('P1 migration upgrades v1 without removing domain or authentication data', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pomodoro-v2-')), filename = join(dir, 'test.sqlite');
  try {
    const old = new Database(filename); old.exec(readFileSync(new URL('../src/db/schema.sql', import.meta.url), 'utf8'));
    old.prepare('INSERT INTO users VALUES (?,?,?,?)').run(1, 'migration', 'hash', 1);
    old.prepare('INSERT INTO auth_sessions VALUES (?,?,?,?)').run('sid', '{}', 1, 100); old.close();
    const db = openDatabase(filename);
    try { assert.equal(db.pragma('user_version', { simple: true }), SCHEMA_VERSION); assert.equal(db.prepare('SELECT count(*) n FROM users').get().n, 1); assert.equal(db.prepare('SELECT count(*) n FROM auth_sessions').get().n, 1); }
    finally { db.close(); }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('P1 history: 10 per page, ordering, effective status filter and ownership', async t => {
  const f = await learner(t); const end = f.time();
  for (let i = 0; i < 23; i++) completed(f, end - i * 1800000);
  const first = (await f.agent.get('/api/history')).body.data;
  assert.equal(first.items.length, 10); assert.equal(first.total, 23); assert.equal(first.totalPages, 3);
  assert.ok(first.items[0].startedAt > first.items[9].startedAt);
  const last = (await f.agent.get('/api/history?page=3')).body.data; assert.equal(last.items.length, 3);
  const oldest = (await f.agent.get('/api/history?sort=oldest')).body.data; assert.ok(oldest.items[0].startedAt < oldest.items[9].startedAt);
  f.db.prepare("INSERT INTO focus_sessions(user_id,goal_id,status,started_at) VALUES (1,?,'IN_PROGRESS',?)").run(f.goal, end - 3300000);
  assert.equal((await f.agent.get('/api/history?status=EXPIRED')).body.data.total, 1);
  assert.equal((await f.agent.get('/api/history?status=IN_PROGRESS')).body.data.total, 0);
  assert.equal(f.db.prepare("SELECT count(*) n FROM focus_sessions WHERE status='IN_PROGRESS'").get().n, 1);
  assert.equal((await f.agent.get('/api/history?page=999')).body.data.page, 3);
  assert.equal((await f.agent.get('/api/history?status=bogus')).status, 400);
  assert.equal((await f.agent.get('/api/history?goalId=999')).status, 404);
  assert.equal((await request(f.server).get('/api/history')).status, 401);
});
test('P1 statistics: KST day boundary, Monday week, zero days, archived completions and invalid range', async t => {
  const f = await learner(t); f.at(Date.parse('2026-12-18T03:00:00Z'));
  completed(f, Date.parse('2026-12-16T14:59:59Z')); completed(f, Date.parse('2026-12-16T15:00:00Z'));
  f.db.prepare("UPDATE goals SET status='ARCHIVED' WHERE id=?").run(f.goal);
  const r = (await f.agent.get('/api/statistics?from=2026-12-16&to=2026-12-18')).body.data;
  assert.deepEqual(r.days.map(d => d.completedSessionCount), [1, 1, 0]); assert.equal(r.period.focusMinutes, 50);
  assert.equal(r.currentWeek.from, '2026-12-14'); assert.equal(r.currentWeek.activeDays, 2);
  assert.equal(kstDate(Date.parse('2026-12-16T15:00:00Z')), '2026-12-17');
  assert.equal(weekStart(Date.parse('2026-12-20T03:00:00Z')), '2026-12-14');
  assert.equal((await f.agent.get('/api/statistics?from=2026-02-30')).status, 400);
  assert.equal((await f.agent.get('/api/statistics?from=2020-01-01&to=2026-12-18')).status, 400);
  assert.equal((await request(f.server).get('/api/statistics')).status, 401);
});
test('P1 return feedback: first/2-day completion excluded, 3-day return emitted once and acknowledged', async t => {
  const f = await learner(t);
  async function finishAt(date) {
    f.at(Date.parse(date));
    const start = await f.send('post', '/api/focus-sessions', { goalId: f.goal });
    f.advance(1500000);
    assert.equal((await f.send('post', `/api/focus-sessions/${start.body.data.id}/complete`)).status, 200);
    return start.body.data.id;
  }
  await finishAt('2026-12-10T00:00:00Z'); assert.equal((await f.agent.get('/api/return-feedback')).body.data.feedback, null);
  await finishAt('2026-12-12T00:00:00Z'); assert.equal((await f.agent.get('/api/return-feedback')).body.data.feedback, null);
  const sid = await finishAt('2026-12-15T00:00:00Z');
  const r = (await f.agent.get('/api/return-feedback')).body.data.feedback; assert.equal(r.gapDays, 3); assert.equal(r.sessionId, sid);
  assert.equal((await f.send('post', `/api/focus-sessions/${sid}/complete`)).status, 409);
  assert.equal(f.db.prepare('SELECT count(*) n FROM return_feedback').get().n, 1);
  assert.equal((await request(f.server).post(`/api/return-feedback/${sid}/acknowledge`)).status, 401);
  assert.equal((await f.agent.post(`/api/return-feedback/${sid}/acknowledge`)).status, 403);
  assert.equal((await f.send('post', `/api/return-feedback/${sid}/acknowledge`)).status, 200);
  assert.equal((await f.send('post', `/api/return-feedback/${sid}/acknowledge`)).status, 200);
  assert.equal((await f.agent.get('/api/return-feedback')).body.data.feedback, null);
});
