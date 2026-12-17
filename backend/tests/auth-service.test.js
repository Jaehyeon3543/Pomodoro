import test from 'node:test';
import assert from 'node:assert/strict';
import argon2 from 'argon2';
import { openDatabase } from '../src/db/index.js';
import { createAuthService } from '../src/services/auth.js';

async function fixture(t) {
  const db = openDatabase(); t.after(() => db.close());
  return { db, auth: await createAuthService(db, () => 1234) };
}
const password = 'study-only-' + '🔒'.repeat(5);
const input = (username = 'Learner', pass = password) => ({ username, password: pass, passwordConfirm: pass });
const rejects = (promise, status, code) => assert.rejects(promise, e => e.status === status && e.code === code);

test('auth service: register returns public fields and stores Argon2id hash only', async t => {
  const { db, auth } = await fixture(t);
  assert.deepEqual(await auth.register(input()), { id: 1, username: 'Learner' });
  const row = db.prepare('SELECT * FROM users').get();
  assert.match(row.password_hash, /^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  assert.notEqual(row.password_hash, password);
  assert.equal(await argon2.verify(row.password_hash, password), true);
  assert.equal(row.created_at, 1234);
  assert.deepEqual(auth.me(1), { id: 1, username: 'Learner' });
});

test('auth service: case-insensitive duplicate registration and login', async t => {
  const { auth } = await fixture(t);
  await auth.register(input());
  await rejects(auth.register(input('learner')), 409, 'USERNAME_TAKEN');
  assert.deepEqual(await auth.login({ username: 'LEARNER', password }), { id: 1, username: 'Learner' });
});

test('auth service: Unicode password limits 14/15/128/129 count code points', async t => {
  const { auth } = await fixture(t);
  for (const count of [14, 129]) await rejects(auth.register(input('bad_' + count, '🔒'.repeat(count))), 400, 'VALIDATION_ERROR');
  for (const count of [15, 128]) {
    const body = input('good_' + count, '🔒'.repeat(count));
    await auth.register(body);
    assert.equal((await auth.login({ username: body.username, password: body.password })).username, body.username);
  }
});

test('auth service: password whitespace is preserved, confirmation is exact', async t => {
  const { auth } = await fixture(t);
  const body = input('spaces', '  long password with spaces  ');
  await auth.register(body);
  assert.ok(await auth.login({ username: body.username, password: body.password }));
  await rejects(auth.login({ username: body.username, password: body.password.trim() }), 401, 'INVALID_CREDENTIALS');
  await rejects(auth.register({ ...input('confirm'), passwordConfirm: password + ' ' }), 400, 'VALIDATION_ERROR');
});

test('auth service: username boundaries, malformed types and unknown fields rejected', async t => {
  const { auth } = await fixture(t);
  for (const username of ['abc', 'a'.repeat(21), '한글아이디', ' user', "u';--", null]) {
    await rejects(auth.register(input(username)), 400, 'VALIDATION_ERROR');
  }
  for (const username of ['a_b1', 'a'.repeat(20)]) await auth.register(input(username));
  for (const body of [null, [], {}, { ...input(), admin: true }, input('badpass', 123), input('broken', '\ud800'.repeat(15))]) {
    await rejects(auth.register(body), 400, 'VALIDATION_ERROR');
  }
});

test('auth service: nonexistent user and wrong password have identical failure', async t => {
  const { auth } = await fixture(t);
  await auth.register(input());
  const failures = [];
  for (const username of ['Learner', 'Missing']) {
    try { await auth.login({ username, password: 'incorrect-password' }); }
    catch (e) { failures.push({ status: e.status, code: e.code, message: e.message }); }
  }
  assert.equal(failures.length, 2);
  assert.deepEqual(failures[0], failures[1]);
  assert.equal(failures[0].status, 401);
});

test('auth service: concurrent case variants create exactly one account', async t => {
  const { db, auth } = await fixture(t);
  const result = await Promise.allSettled([auth.register(input('SameUser')), auth.register(input('sameuser'))]);
  assert.equal(result.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(result.find(r => r.status === 'rejected').reason.code, 'USERNAME_TAKEN');
  assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 1);
});
