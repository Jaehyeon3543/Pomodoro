import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { openDatabase } from './db/index.js';
import { createAuthService } from './services/auth.js';
import { ApiError, fail } from './services/errors.js';
import { SQLiteStore, IDLE_TTL } from './middleware/session-store.js';
import { authRoutes } from './routes/auth.js';
import { studyRoutes } from './routes/study.js';
import { historyRoutes } from './routes/history.js';
import { statisticsRoutes } from './routes/statistics.js';
import { returnFeedbackRoutes } from './routes/return-feedback.js';
import { breakRoutes } from './routes/breaks.js';
import { accountRoutes } from './routes/account.js';
import { domain } from './services/domain.js';

export async function createApp({ config, db = openDatabase(config.dbPath), now = Date.now, onError = () => {} }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(helmet({
    strictTransportSecurity: config.secure ? undefined : false,
    // Browsers ignore COOP on untrustworthy (public HTTP) origins and log an error for every page.
    crossOriginOpenerPolicy: config.httpDeployment ? false : undefined,
    contentSecurityPolicy: { directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"],
      styleSrc: ["'self'"], fontSrc: ["'self'"], imgSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"], frameAncestors: ["'none'"],
      upgradeInsecureRequests: config.secure ? [] : null,
    } },
  }));
  app.use((req, res, next) => {
    if (config.secure && !req.secure) return next(new ApiError(400, 'HTTPS_REQUIRED', 'HTTPS 연결이 필요합니다.'));
    next();
  });
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Server-Time', new Date(now()).toISOString());
    next();
  });
  app.use(express.json({ limit: '16kb', strict: true }));
  const store = new SQLiteStore(db, now);
  app.use('/api', session({
    name: config.cookieName, secret: config.secret, store,
    resave: false, saveUninitialized: false, rolling: true,
    cookie: { httpOnly: true, sameSite: 'lax', secure: config.secure, path: '/', maxAge: IDLE_TTL },
  }));
  const auth = await createAuthService(db, now);
  app.use('/api/auth', authRoutes({ auth, now, config }));
  app.use('/api', studyRoutes({ service: domain(db, now), auth, now, config }));
  app.use('/api', breakRoutes({ db, auth, now, config }));
  app.use('/api', accountRoutes({ db, auth, now, config }));
  app.use('/api', historyRoutes({ db, auth, now }));
  app.use('/api', statisticsRoutes({ db, auth, now }));
  app.use('/api', returnFeedbackRoutes({ db, auth, now, config }));
  app.use('/api', (req, res) => fail(404, 'NOT_FOUND', 'API를 찾을 수 없습니다.'));

  if (existsSync(join(config.staticDir, 'index.html'))) {
    app.use(express.static(config.staticDir));
    app.get('/{*path}', (req, res) => res.sendFile(join(config.staticDir, 'index.html')));
  } else {
    app.get('/', (req, res) => res.status(503).type('text').send('Vue 화면은 아직 빌드되지 않았습니다. 인증 API는 /api/auth에서 사용할 수 있습니다.'));
  }
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    let status = 500, code = 'INTERNAL_ERROR', message = '서버에서 요청을 처리하지 못했습니다.';
    if (error instanceof ApiError) ({ status, code, message } = error);
    else if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
      status = 400; code = 'VALIDATION_ERROR'; message = '올바른 크기의 JSON 본문이 필요합니다.';
    } else onError({ code: 'INTERNAL_ERROR' }); // Never log request bodies, SQL or credentials.
    res.status(status).json({ error: { code, message } });
  });
  return { app, db, store };
}
