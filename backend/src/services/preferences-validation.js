import { fields, fail } from './errors.js';
export const DEFAULT_PREFERENCES = Object.freeze({ focusMinutes: 25, breakMinutes: 5, alarmEnabled: true, alarmVolume: 60 });
export function validatePreferences(body) {
  fields(body, ['focusMinutes', 'breakMinutes', 'alarmEnabled', 'alarmVolume']);
  if (!Number.isInteger(body.focusMinutes) || body.focusMinutes < 1 || body.focusMinutes > 180 ||
      !Number.isInteger(body.breakMinutes) || body.breakMinutes < 1 || body.breakMinutes > 60 ||
      typeof body.alarmEnabled !== 'boolean' || !Number.isInteger(body.alarmVolume) || body.alarmVolume < 0 || body.alarmVolume > 100) {
    fail(400, 'VALIDATION_ERROR', '집중 1~180분, 휴식 1~60분, 음량 0~100 범위의 정수와 알람 설정을 확인해 주세요.');
  }
  return body;
}
