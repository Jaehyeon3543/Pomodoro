import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';
const base = { SESSION_SECRET: 'test-only-secret-'.repeat(3) };

test('config: development defaults use loopback and stable database path', () => {
  const c = loadConfig(base);
  assert.equal(c.host, '127.0.0.1'); assert.equal(c.port, 3000);
  assert.equal(c.production, false); assert.equal(c.trustProxy, false);
  assert.ok(c.origins.includes('http://localhost:5173'));
  assert.match(c.dbPath, /\/data\/pomodoro\.sqlite$/);
});
test('config: missing/short secret and malformed port/mode fail closed', () => {
  for (const values of [{ SESSION_SECRET: '' }, { SESSION_SECRET: 'short' }, { PORT: '0' }, { PORT: 'abc' }, { NODE_ENV: 'prod' }]) {
    assert.throws(() => loadConfig({ ...base, ...values }));
  }
});
test('config: production requires explicit HTTPS origin and trusted proxy address', () => {
  const prod = { ...base, NODE_ENV: 'production' };
  for (const values of [{}, { APP_ORIGINS: 'http://example.test' }, { APP_ORIGINS: 'https://example.test/path' }, { APP_ORIGINS: 'https://example.test', TRUST_PROXY: 'true' }]) {
    assert.throws(() => loadConfig({ ...prod, ...values }));
  }
  const c = loadConfig({ ...prod, APP_ORIGINS: 'https://example.test', TRUST_PROXY: '127.0.0.1' });
  assert.equal(c.production, true); assert.equal(c.cookieName, '__Host-pomodoro.sid');
});
test('config: development HTTP cannot silently bind externally or accept remote origins', () => {
  assert.throws(() => loadConfig({ ...base, HOST: '0.0.0.0' }));
  assert.throws(() => loadConfig({ ...base, APP_ORIGINS: 'http://example.test' }));
});

test('config: local Docker HTTP exception cannot be enabled in production', () => {
  assert.equal(loadConfig({ ...base, HOST: '0.0.0.0', DEV_CONTAINER_HTTP: '1' }).host, '0.0.0.0');
  assert.throws(() => loadConfig({ ...base, NODE_ENV: 'production', DEV_CONTAINER_HTTP: '1', APP_ORIGINS: 'https://example.test' }));
});
