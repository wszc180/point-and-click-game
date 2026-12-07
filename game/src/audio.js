// Synthesized sound effects (WebAudio, no audio files). Silent when
// AudioContext is unavailable (headless screenshots) or before a gesture.
let ctx = null;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type = 'sine', vol = 0.08, when = 0) {
  const a = ac();
  if (!a) return;
  try {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, a.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + when + dur);
    o.connect(g).connect(a.destination);
    o.start(a.currentTime + when);
    o.stop(a.currentTime + when + dur);
  } catch { /* sound is decoration, never fatal */ }
}

export function sfx(kind) {
  if (kind === 'click') blip(520, 0.06, 'sine', 0.04);
  else if (kind === 'select') blip(660, 0.07, 'triangle', 0.05);
  else if (kind === 'good') { blip(523, 0.1, 'sine', 0.06); blip(784, 0.14, 'sine', 0.06, 0.09); }
  else if (kind === 'start') { blip(392, 0.12, 'triangle', 0.06); blip(523, 0.12, 'triangle', 0.06, 0.1); blip(659, 0.2, 'triangle', 0.06, 0.2); }
}
