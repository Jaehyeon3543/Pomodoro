// Isolated local Docker validation. Removes only the randomly named resources it creates.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
const suffix = randomBytes(6).toString('hex');
const container = `pomodoro-smoke-${suffix}`, volume = `${container}-data`;
const image = process.env.SMOKE_IMAGE || 'pomodoro-qa-app';
const env = { ...process.env, SESSION_SECRET: randomBytes(48).toString('hex') };
function docker(args) {
  const result = spawnSync('docker', args, { encoding: 'utf8', env });
  if (result.status !== 0) throw new Error(result.stderr || 'Docker command failed');
  return result.stdout.trim();
}
async function run() {
  docker(['run', '-d', '--name', container, '-e', 'SESSION_SECRET', '-e', 'NODE_ENV=development', '-e', 'DEV_CONTAINER_HTTP=1', '-e', 'APP_ORIGINS=http://localhost:3000', '-p', '127.0.0.1::3000', '-v', `${volume}:/app/data`, image]);
  const binding = docker(['port', container, '3000/tcp']);
  const base = `http://${binding}`;
  for (let i = 0; i < 100; i++) {
    try { const response = await fetch(base); if (response.status === 200) return base; }
    catch { /* container still starting */ }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Container did not become ready');
}
let createdVolume = false;
try {
  docker(['volume', 'create', volume]); createdVolume = true;
  let base = await run(), cookie, csrf;
  async function api(path, body, method = body === undefined ? 'GET' : 'POST') {
    const response = await fetch(base + '/api' + path, {
      method, headers: { Origin: 'http://localhost:3000', ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const nextCookie = response.headers.get('set-cookie');
    if (nextCookie) cookie = nextCookie.split(';')[0];
    csrf = response.headers.get('x-csrf-token') || csrf;
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  }
  assert.equal((await api('/auth/me')).status, 401);
  const password = randomBytes(18).toString('hex');
  assert.equal((await api('/auth/register', { username: 'dockertest', password, passwordConfirm: password })).status, 201);
  assert.equal((await api('/auth/login', { username: 'dockertest', password })).status, 200);
  const goal = await api('/goals', { title: 'Docker volume persistence' });
  assert.equal(goal.status, 201);
  docker(['stop', container]); docker(['rm', container]);
  base = await run();
  assert.equal((await api('/auth/me')).status, 200);
  assert.equal((await api(`/goals/${goal.body.data.id}`)).body.data.title, 'Docker volume persistence');
  assert.equal((await api(`/goals/${goal.body.data.id}/archive`, undefined, 'POST')).status, 200);
  assert.equal((await api(`/goals/${goal.body.data.id}`, undefined, 'DELETE')).status, 409);
  console.log('Docker smoke PASS: static Vue, register/login, goal, container recreation, persistent authentication/data, archived DELETE rejection.');
} finally {
  const exists = spawnSync('docker', ['container', 'inspect', container], { stdio: 'ignore' }).status === 0;
  if (exists) { docker(['stop', container]); docker(['rm', container]); }
  if (createdVolume) docker(['volume', 'rm', volume]);
}
