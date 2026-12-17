import { createServer } from 'node:http';
import { once } from 'node:events';
import request from 'supertest';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db/index.js';

export const PASSWORD = 'test-password-🔒🔒🔒🔒🔒';
export const ORIGIN = 'http://localhost:3000';
export async function setup(t, options = {}) {
  let time = Date.now();
  const config = loadConfig({ NODE_ENV: 'test', SESSION_SECRET: 'isolated-test-secret-'.repeat(3), ...options.env });
  const db = openDatabase(options.dbPath);
  const { app, store } = await createApp({ config, db, now: () => time });
  const server = createServer(app);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { await new Promise(resolve => server.close(resolve)); db.close(); });
  const agent = request.agent(server);
  let token;
  async function bootstrap() {
    const r = await agent.get('/api/auth/me'); token = r.headers['x-csrf-token']; return r;
  }
  async function send(method, path, body) {
    const r = await agent[method](path).set('Origin', config.origins[0]).set('X-CSRF-Token', token ?? '').send(body);
    if (r.headers['x-csrf-token']) token = r.headers['x-csrf-token'];
    return r;
  }
  return { app, db, store, server, agent, config, bootstrap, send,
    at: n => { time = n; }, advance: n => { time += n; }, time: () => time,
    token: () => token,
    async register(username = 'Learner') { return send('post', '/api/auth/register', { username, password: PASSWORD, passwordConfirm: PASSWORD }); },
    async login(username = 'Learner') { return send('post', '/api/auth/login', { username, password: PASSWORD }); },
  };
}
