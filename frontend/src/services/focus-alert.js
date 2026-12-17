// 25-minute completion alert. Browsers allow sound and notification permission only
// after a user gesture, so prepareAlerts() runs from the "집중 시작" click.
let audio;

export function prepareAlerts() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext && !audio) audio = new AudioContext();
    if (audio?.state === 'suspended') audio.resume().catch(() => {});
  } catch { audio = undefined; }
  try {
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
  } catch { /* notifications are optional */ }
}

function beep() {
  if (!audio || audio.state !== 'running') return;
  const start = audio.currentTime;
  [0, 0.35].forEach(offset => {
    const tone = audio.createOscillator(), gain = audio.createGain();
    tone.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(0.2, start + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.25);
    tone.connect(gain).connect(audio.destination);
    tone.start(start + offset); tone.stop(start + offset + 0.3);
  });
}

export function alertReady(goalTitle, deadline) {
  try { beep(); } catch { /* sound is optional */ }
  try {
    if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
      new Notification('25분 집중을 마쳤어요', { body: `${goalTitle ? goalTitle + ' · ' : ''}${deadline}까지 완료를 눌러야 기록돼요.`, tag: 'pomodoro-ready' });
    }
  } catch { /* notifications are optional */ }
}
