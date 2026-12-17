let csrf = '';
let anchorServer = Date.now();
let anchorPerformance = performance.now();
export const serverNow = () => anchorServer + performance.now() - anchorPerformance;
export class ApiError extends Error {
  constructor(message, status, code) { super(message); this.status = status; this.code = code; }
}
export async function api(path, { method = 'GET', body } = {}) {
  const began = performance.now();
  const headers = { Accept: 'application/json' };
  if (method !== 'GET') headers['X-CSRF-Token'] = csrf;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetch('/api' + path, { method, credentials: 'same-origin', headers,
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  } catch {
    throw new ApiError('서버 응답을 확인하지 못했습니다. 다시 조회하여 처리 결과를 확인해 주세요.', 0, 'NETWORK_ERROR');
  }
  const stamp = Date.parse(response.headers.get('X-Server-Time'));
  if (Number.isFinite(stamp)) {
    anchorServer = stamp + (performance.now() - began) / 2;
    anchorPerformance = performance.now();
  }
  const token = response.headers.get('X-CSRF-Token');
  if (token) csrf = token;
  if (response.status === 204) return null;
  let payload;
  try { payload = await response.json(); }
  catch { throw new ApiError('서버 응답 형식을 확인할 수 없습니다. 다시 조회해 주세요.', response.status, 'INVALID_RESPONSE'); }
  if (!response.ok) throw new ApiError(payload.error?.message || '요청을 처리하지 못했습니다.', response.status, payload.error?.code);
  return payload.data;
}
export const formatTime = value => value ? new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
}).format(new Date(value)) : '완료 기록 없음';
export const formatClock = value => new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit',
}).format(new Date(value));
export const formatDay = value => new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'long',
}).format(value);
