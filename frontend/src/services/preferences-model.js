export const defaultPreferences=()=>({focusMinutes:25,breakMinutes:5,alarmEnabled:true,alarmVolume:60});
export function preferenceError(p) {
  if(!Number.isInteger(p.focusMinutes)||p.focusMinutes<1||p.focusMinutes>180)return '집중 시간은 1~180분의 정수로 입력해 주세요.';
  if(!Number.isInteger(p.breakMinutes)||p.breakMinutes<1||p.breakMinutes>60)return '휴식 시간은 1~60분의 정수로 입력해 주세요.';
  if(!Number.isInteger(p.alarmVolume)||p.alarmVolume<0||p.alarmVolume>100)return '음량은 0~100으로 설정해 주세요.';
  return '';
}
