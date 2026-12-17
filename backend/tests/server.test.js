import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { openDatabase } from '../src/db/index.js';

const root = fileURLToPath(new URL('../../', import.meta.url));

test('server entrypoint: startup, HTTP auth bootstrap and graceful shutdown', { timeout: 15000 }, async () => {
  const probe = createServer(); probe.listen(0, '127.0.0.1'); await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const dir = mkdtempSync(join(tmpdir(), 'pomodoro-server-'));
  const fixtureDb = openDatabase(join(dir, 'app.sqlite'));
  fixtureDb.prepare('INSERT INTO auth_sessions VALUES (?,?,?,?)').run('expired-bootstrap', '{}', 0, 1);
  fixtureDb.close();
  const child = spawn(process.execPath, ['backend/src/server.js'], {
    cwd: root,
    env: { PATH: process.env.PATH, NODE_ENV: 'development', PORT: String(port), HOST: '127.0.0.1',
      DB_PATH: join(dir, 'app.sqlite'), SESSION_SECRET: randomBytes(32).toString('hex') },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const exit = once(child, 'exit');
  try {
    const ready = new Promise((resolve, reject) => {
      let output = '';
      child.stdout.on('data', chunk => { output += chunk.toString(); if (output.includes('API listening')) resolve(); });
      child.once('error', reject);
      child.once('exit', code => reject(new Error(`Server exited before ready: ${code}`)));
    });
    await ready;
    const inspectedDb = openDatabase(join(dir, 'app.sqlite'));
    try { assert.equal(inspectedDb.prepare('SELECT 1 FROM auth_sessions WHERE sid=?').get('expired-bootstrap'), undefined); }
    finally { inspectedDb.close(); }
    const r = await fetch(`http://127.0.0.1:${port}/api/auth/me`);
    assert.equal(r.status, 401);
    assert.equal((await r.json()).error.code, 'UNAUTHENTICATED');
    assert.match(r.headers.get('x-csrf-token'), /^[a-f0-9]{64}$/);
    const home = await fetch(`http://127.0.0.1:${port}/`);
    const built = existsSync(join(root, 'frontend/dist/index.html'));
    assert.equal(home.status, built ? 200 : 503);
    const html = await home.text();
    if (built) assert.match(html, /<div id="app"><\/div>/);
    child.kill('SIGTERM');
    const [code] = await exit;
    assert.equal(code, 0);
  } finally {
    if (child.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await exit; }
    rmSync(dir, { recursive: true, force: true });
  }
});

test('server entrypoint: missing secret prevents startup', { timeout: 10000 }, async () => {
  const child = spawn(process.execPath, ['backend/src/server.js'], {
    cwd: root, env: { PATH: process.env.PATH, NODE_ENV: 'development' }, stdio: 'ignore',
  });
  const [code] = await once(child, 'exit');
  assert.equal(code, 1);
});
