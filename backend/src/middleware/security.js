import { randomBytes, timingSafeEqual } from 'node:crypto';
import { ApiError, fail } from '../services/errors.js';
import { ABSOLUTE_TTL, IDLE_TTL } from './session-store.js';

export function issueCsrf(req, res) {
  if (!req.session.csrfToken) req.session.csrfToken = randomBytes(32).toString('hex');
  res.set('X-CSRF-Token', req.session.csrfToken);
}

export function csrfProtection(origins) {
  return (req, res, next) => {
    const origin = req.get('Origin');
    const token = req.get('X-CSRF-Token');
    const expected = req.session?.csrfToken;
    if (!origins.includes(origin) || req.get('Sec-Fetch-Site') === 'cross-site' ||
        typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token) ||
        typeof expected !== 'string' || !timingSafeEqual(Buffer.from(token), Buffer.from(expected))) {
      fail(403, 'CSRF_INVALID', '요청을 확인할 수 없습니다. 새로고침 후 다시 시도해 주세요.');
    }
    next();
  };
}

export function requireAuth(auth, now) {
  return (req, res, next) => {
    if (!req.session?.userId || !Number.isFinite(req.session.loginAt)) {
      fail(401, 'UNAUTHENTICATED', '로그인이 필요합니다.');
    }
    const remaining = req.session.loginAt + ABSOLUTE_TTL - now();
    if (remaining <= 0) {
      return req.session.destroy(error => next(error ?? new ApiError(401, 'UNAUTHENTICATED', '로그인이 만료되었습니다.')));
    }
    req.user = auth.me(req.session.userId);
    req.session.cookie.maxAge = Math.min(IDLE_TTL, remaining);
    next();
  };
}
