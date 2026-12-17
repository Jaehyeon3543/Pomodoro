export class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
export const fail = (status, code, message) => { throw new ApiError(status, code, message); };
export function fields(value, allowed, required = allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(k => !allowed.includes(k)) || required.some(k => !Object.hasOwn(value,k))) {
    fail(400,'VALIDATION_ERROR','요청 필드를 확인해 주세요.');
  }
}
export function id(value) {
  if (!['string','number'].includes(typeof value) || !/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) fail(400,'VALIDATION_ERROR','올바른 ID가 필요합니다.');
  return Number(value);
}
export function title(value) {
  if (typeof value !== 'string' || !value.isWellFormed() || [...value.trim()].length < 1 || [...value.trim()].length > 100 || value.includes('\0')) fail(400,'VALIDATION_ERROR','목표는 1~100자로 입력해 주세요.');
  return value.trim();
}
