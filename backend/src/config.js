import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { isIP } from 'node:net';

const root = fileURLToPath(new URL('../../', import.meta.url));
export const databasePath = (env = process.env) => resolve(root, env.DB_PATH ?? 'data/pomodoro.sqlite');
export function loadConfig(env = process.env) {
  const mode = env.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(mode)) throw new Error('Invalid NODE_ENV');
  const production = mode === 'production';
  if (typeof env.SESSION_SECRET !== 'string' || Buffer.byteLength(env.SESSION_SECRET) < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 bytes');
  }
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
  const localContainer = env.DEV_CONTAINER_HTTP === '1';
  if (production && localContainer) throw new Error('DEV_CONTAINER_HTTP is prohibited in production');
  // Explicit public HTTP deployment (no TLS available). Opt-in only, production only,
  // exactly one HTTP origin, and no proxy trust so X-Forwarded-* cannot change security.
  const httpDeployment = env.HTTP_DEPLOYMENT === '1';
  if (httpDeployment && !production) throw new Error('HTTP_DEPLOYMENT requires NODE_ENV=production');
  if (httpDeployment && env.TRUST_PROXY) throw new Error('HTTP_DEPLOYMENT must not trust proxy headers');
  const host = env.HOST ?? (production ? '0.0.0.0' : '127.0.0.1');
  if (!isIP(host)) throw new Error('HOST must be an IP address');
  if (!production && !localContainer && !['127.0.0.1', '::1'].includes(host)) throw new Error('Development HTTP must bind to loopback');
  const origins = (env.APP_ORIGINS ?? (production ? '' : `http://localhost:${port},http://127.0.0.1:${port},http://localhost:5173,http://127.0.0.1:5173`))
    .split(',').map(s => s.trim()).filter(Boolean);
  if (!origins.length) throw new Error('APP_ORIGINS is required in production');
  if (httpDeployment && origins.length !== 1) throw new Error('HTTP_DEPLOYMENT requires exactly one origin');
  for (const origin of origins) {
    const url = new URL(origin);
    if (url.origin !== origin || url.username || url.password || !['http:', 'https:'].includes(url.protocol)) throw new Error('APP_ORIGINS must contain exact origins');
    if (production && !httpDeployment && url.protocol !== 'https:') throw new Error('Production requires HTTPS origins');
    if (httpDeployment && url.protocol !== 'http:') throw new Error('HTTP_DEPLOYMENT origin must use http');
    if (!production && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('Development origins must use localhost');
  }
  // Never trust arbitrary forwarding headers or hop counts. Use the actual proxy IP.
  const trustProxy = env.TRUST_PROXY || false;
  if (trustProxy && trustProxy !== 'loopback' && !isIP(trustProxy)) throw new Error('TRUST_PROXY must be loopback or one trusted proxy IP');
  const secure = production && !httpDeployment;
  // Cookies are not isolated by port: on a shared host, name the cookie after the public port.
  const httpCookie = httpDeployment && `pomodoro-${new URL(origins[0]).port || '80'}.sid`;
  return Object.freeze({
    mode, production, httpDeployment, secure, host, port, origins, trustProxy, secret: env.SESSION_SECRET,
    dbPath: databasePath(env),
    staticDir: resolve(root, 'frontend/dist'),
    cookieName: secure ? '__Host-pomodoro.sid' : httpCookie || 'pomodoro.sid',
  });
}
