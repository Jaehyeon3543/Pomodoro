import { prepareAudio, beep } from './alarm-audio.js';
import { alarmPreferences } from './alarm-preferences.js';
export function prepareAlerts() {
  if(!alarmPreferences().alarmEnabled) return;
  prepareAudio();
  try {
    if('Notification' in window&&Notification.permission==='default') Notification.requestPermission().catch(()=>{});
  } catch { /* HTTP and unsupported browsers may not provide notifications. */ }
}
function notify(title,body,tag) {
  const p=alarmPreferences();if(!p.alarmEnabled)return;
  try {beep(p.alarmVolume);} catch { /* optional audio */ }
  try {
    if('Notification' in window&&Notification.permission==='granted'&&document.hidden) new Notification(title,{body,tag});
  } catch { /* optional notification */ }
}
export function alertReady(goalTitle,deadline,minutes=25) {
  notify(`${minutes}분 집중을 마쳤어요`,`${goalTitle?goalTitle+' · ':''}${deadline}까지 완료를 눌러야 기록돼요.`,'pomodoro-ready');
}
export function alertBreakReady() {
  notify('휴식 시간이 끝났어요','다음 집중을 시작할지 선택해 주세요.','pomodoro-break-ready');
}
export function previewAlarm(value) {
  if(!value.alarmEnabled)return;
  prepareAudio();try {beep(value.alarmVolume);} catch { /* optional preview */ }
}
