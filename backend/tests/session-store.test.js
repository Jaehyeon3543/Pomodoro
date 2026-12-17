import test from 'node:test';
import assert from 'node:assert/strict';
import { promisify } from 'node:util';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../src/db/index.js';
import { SQLiteStore, DAY } from '../src/middleware/session-store.js';

function fixture(t, filename) {
  const db = openDatabase(filename);
  t.after(() => db.close());
  let time = 0;
  const store = new SQLiteStore(db, () => time);
  return { db, store, at: n => { time = n; },
    set: promisify(store.set.bind(store)), get: promisify(store.get.bind(store)),
    touch: promisify(store.touch.bind(store)), destroy: promisify(store.destroy.bind(store)) };
}

test('store: idle expiration rejects exactly day 7', async t => {
  const f = fixture(t);
  await f.set('idle', { loginAt: 0, userId: 1 });
  f.at(7 * DAY - 1);
  assert.equal((await f.get('idle')).userId, 1);
  f.at(7 * DAY);
  assert.equal(await f.get('idle'), null);
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM auth_sessions').get().n, 0);
});

test('store: activity extends idle time but never absolute day 14, including loginAt=0', async t => {
  const f = fixture(t), data = { loginAt: 0, userId: 1 };
  await f.set('active', data);
  for (const day of [6, 12, 13]) {
    f.at(day * DAY); await f.touch('active', data);
    assert.equal((await f.get('active')).userId, 1);
  }
  f.at(14 * DAY - 1);
  assert.ok(await f.get('active'));
  f.at(14 * DAY);
  assert.equal(await f.get('active'), null);
});

test('store: logout revocation rejects late save and touch from concurrent responses', async t => {
  const f = fixture(t), data = { loginAt: 0, userId: 1 };
  await f.set('logout', data);
  await f.destroy('logout');
  await Promise.all([f.set('logout', data), f.touch('logout', data)]);
  assert.equal(await f.get('logout'), null);
});

test('store: expired sessions cannot be revived by late save or touch', async t => {
  const f = fixture(t), data = { loginAt: 0, userId: 1 };
  await f.set('save', data); await f.set('touch', data);
  f.at(7 * DAY);
  await f.set('save', data); await f.touch('touch', data);
  assert.equal(await f.get('save'), null);
  assert.equal(await f.get('touch'), null);
});

test('store: re-saving session data cannot extend absolute expiration', async t => {
  const f = fixture(t);
  await f.set('stable', { loginAt: 0 });
  f.at(6 * DAY);
  await f.set('stable', { loginAt: 6 * DAY });
  assert.equal(f.db.prepare('SELECT absolute_expires FROM auth_sessions').get().absolute_expires, 14 * DAY);
});

test('store: authentication persists when a file database is reopened', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'pomodoro-store-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'app.sqlite');
  const db = openDatabase(path), store = new SQLiteStore(db, () => 1000);
  await promisify(store.set.bind(store))('persistent', { loginAt: 1000, userId: 7 });
  db.close();
  const f = fixture(t, path); f.at(2000);
  assert.equal((await f.get('persistent')).userId, 7);
});

test('QA-02: sweep removes unvisited expired sessions, preserves active ones and blocks late writes', async t => {
  const f = fixture(t);
  await f.set('anonymous', { csrfToken: 'token' });
  await f.set('idle', { loginAt: 0, userId: 1 });
  await f.set('absolute', { loginAt: 0, userId: 2 });
  await f.set('active', { loginAt: 0, userId: 3 });
  await f.destroy('old-revocation');
  f.at(6 * DAY);
  await f.touch('absolute', {});
  await f.touch('active', {});
  f.at(7 * DAY);
  assert.equal(f.store.pruneExpired(), 2);
  assert.ok(await f.get('active'));
  await f.set('anonymous', { csrfToken: 'late' });
  await f.touch('idle', {});
  assert.equal(await f.get('anonymous'), null);
  assert.equal(await f.get('idle'), null);
  f.at(12 * DAY); await f.touch('absolute', {});
  f.at(13 * DAY); await f.set('fresh', { loginAt: 13 * DAY, userId: 4 });
  f.at(14 * DAY);
  assert.equal(f.store.pruneExpired(), 2);
  assert.ok(await f.get('fresh'));
  assert.equal(f.db.prepare('SELECT 1 FROM revoked_sessions WHERE sid=?').get('old-revocation'), undefined);
});
