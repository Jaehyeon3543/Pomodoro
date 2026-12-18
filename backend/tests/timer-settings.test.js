import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers.js';
const options={focusMinutes:1,breakMinutes:1,alarmEnabled:false,alarmVolume:30};
async function fixture(t) {
  const f=await setup(t);await f.bootstrap();await f.register();await f.login();
  const goal=(await f.send('post','/api/goals',{title:'Variable timer'})).body.data.id;
  return {...f,goal};
}
test('account settings validate fields and snapshot focus, with measured completion windows',async t=>{
  const f=await fixture(t);
  assert.equal((await f.agent.get('/api/account/profile')).body.data.username,'Learner');
  assert.equal((await f.agent.get('/api/account/preferences')).body.data.focusMinutes,25);
  for(const body of [{...options,focusMinutes:0},{...options,breakMinutes:61},{...options,alarmVolume:101},{...options,alarmEnabled:'false'}]) assert.equal((await f.send('put','/api/account/preferences',body)).status,400);
  assert.equal((await f.send('put','/api/account/preferences',options)).status,200);
  const s=(await f.send('post','/api/focus-sessions',{goalId:f.goal})).body.data;
  assert.equal(s.focusDurationSeconds,60);
  await f.send('put','/api/account/preferences',{...options,focusMinutes:2});
  assert.equal((await f.agent.get('/api/focus-sessions/current')).body.data.session.focusDurationSeconds,60);
  f.advance(59999);assert.equal((await f.send('post',`/api/focus-sessions/${s.id}/complete`)).status,409);
  f.advance(1);assert.equal((await f.send('post',`/api/focus-sessions/${s.id}/complete`)).status,200);
  assert.equal((await f.agent.get('/api/account/profile')).body.data.focusMinutes,1);
  const stats=(await f.agent.get('/api/statistics')).body.data;assert.equal(stats.period.focusMinutes,1);
});
test('break: idempotent start, restoration, grace, atomic continuation and stop',async t=>{
  const f=await fixture(t);await f.send('put','/api/account/preferences',options);
  const s=(await f.send('post','/api/focus-sessions',{goalId:f.goal})).body.data;
  assert.equal((await f.send('post',`/api/focus-sessions/${s.id}/break`)).status,409);
  f.advance(60000);await f.send('post',`/api/focus-sessions/${s.id}/complete`);
  const b=(await f.send('post',`/api/focus-sessions/${s.id}/break`)).body.data;
  assert.equal(b.durationSeconds,60);
  assert.equal((await f.send('post',`/api/focus-sessions/${s.id}/break`)).body.data.id,b.id);
  assert.equal((await f.agent.get('/api/breaks/current')).body.data.break.status,'RUNNING');
  assert.equal((await f.send('post','/api/focus-sessions',{goalId:f.goal})).status,409);
  assert.equal((await f.send('post',`/api/breaks/${b.id}/continue`)).status,409);
  await f.send('put','/api/account/preferences',{...options,focusMinutes:2});
  f.advance(60000);assert.equal((await f.agent.get('/api/breaks/current')).body.data.break.status,'READY');
  const next=(await f.send('post',`/api/breaks/${b.id}/continue`)).body.data.session;
  assert.equal(next.focusDurationSeconds,120);
  assert.equal((await f.send('post',`/api/breaks/${b.id}/continue`)).body.data.session.id,next.id);
  assert.equal((await f.agent.get('/api/summary')).body.data.completedSessionCount,1);
  f.advance(120000);await f.send('post',`/api/focus-sessions/${next.id}/complete`);
  const b2=(await f.send('post',`/api/focus-sessions/${next.id}/break`)).body.data;
  assert.equal((await f.send('post',`/api/breaks/${b2.id}/stop`)).status,200);
  assert.equal((await f.agent.get('/api/breaks/current')).body.data.break,null);
});
test('variable expiration at focus duration plus 30 minutes stays GET-only until mutation',async t=>{
  const f=await fixture(t);await f.send('put','/api/account/preferences',options);
  const s=(await f.send('post','/api/focus-sessions',{goalId:f.goal})).body.data;
  f.advance(31*60000);
  assert.equal((await f.agent.get(`/api/focus-sessions/${s.id}`)).body.data.status,'EXPIRED');
  assert.equal((await f.agent.get('/api/history?status=EXPIRED')).body.data.total,1);
  assert.equal(f.db.prepare('SELECT status FROM focus_sessions WHERE id=?').get(s.id).status,'IN_PROGRESS');
  assert.equal((await f.send('post',`/api/focus-sessions/${s.id}/cancel`)).body.error.code,'SESSION_EXPIRED');
});
