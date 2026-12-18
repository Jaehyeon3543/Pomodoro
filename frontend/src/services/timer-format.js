export const clockText = seconds => `${String(Math.floor(Math.max(0,seconds)/60)).padStart(2,'0')}:${String(Math.max(0,seconds)%60).padStart(2,'0')}`;
export const minutesText = seconds => `${Math.round(seconds/60)}분`;
export const secondsUntil = (deadline,time) => Math.max(0,Math.ceil((Date.parse(deadline)-time)/1000));
