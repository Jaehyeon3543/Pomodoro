let audio;
export function prepareAudio() {
  try {
    const AudioContext=window.AudioContext||window.webkitAudioContext;
    if(AudioContext&&!audio) audio=new AudioContext();
    if(audio?.state==='suspended') audio.resume().catch(()=>{});
  } catch {audio=undefined;}
}
export function beep(volume) {
  if(!audio||audio.state!=='running'||volume<=0) return;
  const start=audio.currentTime,level=0.2*Math.min(100,volume)/100;
  [0,0.35].forEach(offset=>{
    const tone=audio.createOscillator(),gain=audio.createGain();tone.frequency.value=880;
    gain.gain.setValueAtTime(0.0001,start+offset);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001,level),start+offset+0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001,start+offset+0.25);
    tone.connect(gain).connect(audio.destination);tone.start(start+offset);tone.stop(start+offset+0.3);
  });
}
