let current={alarmEnabled:true,alarmVolume:60};
export function setAlarmPreferences(value) {
  current={alarmEnabled:value?.alarmEnabled!==false,alarmVolume:Math.max(0,Math.min(100,Number(value?.alarmVolume??60)))};
}
export const alarmPreferences=()=>({...current});
