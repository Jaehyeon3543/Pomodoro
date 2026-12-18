export const breakIsPending=value=>value && ['RUNNING','READY'].includes(value.status);
export const breakIsReady=(value,time)=>!!value && breakIsPending(value) && time>=Date.parse(value.endsAt);
export const breakStorageKey=uid=>`pomodoro.pendingBreak.${uid}`;
