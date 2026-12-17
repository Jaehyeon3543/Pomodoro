import { Router } from 'express';
import { requireAuth, csrfProtection } from '../middleware/security.js';
import { fields, id, title, fail } from '../services/errors.js';

export function studyRoutes({ service, auth, now, config }) {
  const router = Router();
  const authenticated = requireAuth(auth, now);
  const csrf = csrfProtection(config.origins);
  const get = (path, handler) => router.get(path, authenticated, (req, res) => res.json({ data: handler(req) }));
  const change = (method, path, handler, status = 200) => router[method](path, authenticated, csrf,
    (req, res) => res.status(status).json({ data: handler(req) }));
  const uid = req => req.user.id;
  const gid = req => id(req.params.goalId);
  const sid = req => id(req.params.sessionId);
  const empty = req => fields(req.body ?? {}, [], []);

  get('/goals', req => {
    fields(req.query, ['status'], []);
    if (req.query.status !== undefined && !['ACTIVE', 'ARCHIVED'].includes(req.query.status)) fail(400, 'VALIDATION_ERROR', '목표 상태를 확인해 주세요.');
    return service.goals(uid(req), req.query.status);
  });
  change('post', '/goals', req => { fields(req.body, ['title']); return service.createGoal(uid(req), title(req.body.title)); }, 201);
  get('/goals/:goalId', req => service.goal(uid(req), gid(req)));
  change('patch', '/goals/:goalId', req => { fields(req.body, ['title']); return service.updateGoal(uid(req), gid(req), title(req.body.title)); });
  for (const [method, suffix, action] of [['delete', '', 'delete'], ['post', '/archive', 'archive'], ['post', '/reactivate', 'reactivate']]) {
    change(method, '/goals/:goalId' + suffix, req => { empty(req); return service.changeGoal(uid(req), gid(req), action); });
  }

  change('post', '/focus-sessions', req => {
    fields(req.body, ['goalId']);
    if (typeof req.body.goalId !== 'number') fail(400, 'VALIDATION_ERROR', 'goalId는 숫자여야 합니다.');
    return service.start(uid(req), id(req.body.goalId));
  }, 201);
  get('/focus-sessions/current', req => service.current(uid(req)));
  get('/focus-sessions', req => {
    fields(req.query, ['goalId', 'limit'], []);
    const limit = req.query.limit === undefined ? 20 : id(req.query.limit);
    if (limit > 1000) fail(400, 'VALIDATION_ERROR', '한 번에 최대 1000개의 기록을 조회할 수 있습니다.');
    return service.sessions(uid(req), req.query.goalId === undefined ? undefined : id(req.query.goalId), limit);
  });
  get('/focus-sessions/:sessionId', req => service.session(uid(req), sid(req)));
  for (const action of ['complete', 'cancel']) {
    change('post', '/focus-sessions/:sessionId/' + action, req => { empty(req); return service.finish(uid(req), sid(req), action); });
  }
  get('/focus-sessions/:sessionId/note', req => service.getNote(uid(req), sid(req)));
  change('put', '/focus-sessions/:sessionId/note', req => {
    fields(req.body, ['content']);
    const content = req.body.content;
    if (typeof content !== 'string' || !content.isWellFormed() || /[\r\n\u0085\u2028\u2029\0]/u.test(content) || [...content.trim()].length > 200) {
      fail(400, 'VALIDATION_ERROR', '메모는 줄바꿈 없이 200자 이하로 입력해 주세요.');
    }
    return service.putNote(uid(req), sid(req), content.trim());
  });
  get('/summary', req => service.summary(uid(req)));
  get('/goals/:goalId/context', req => service.context(uid(req), gid(req)));
  return router;
}
