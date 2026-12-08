// sound.js — a pocket synth: whistle, boot and crowd swell from raw
// oscillators and noise, so the game needs no audio files. Everything is
// guarded; a browser that has not heard a gesture yet simply stays silent.
'use strict';
window.AE = window.AE || {};

AE._audio = null;
AE.soundUnlock = function () {
  try {
    if (!AE._audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) AE._audio = new AC();
    }
    if (AE._audio && AE._audio.state === 'suspended') AE._audio.resume();
  } catch (e) { /* silence is fine */ }
};

function tone(freq, dur, type, gain, when) {
  if (!AE._audio) return;
  try {
    const t0 = AE._audio.currentTime + (when || 0);
    const o = AE._audio.createOscillator();
    const g = AE._audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(AE._audio.destination);
    o.start(t0); o.stop(t0 + dur);
  } catch (e) { /* ignore */ }
}

function noiseBurst(dur, gain, when) {
  if (!AE._audio) return;
  try {
    const t0 = AE._audio.currentTime + (when || 0);
    const len = Math.floor(AE._audio.sampleRate * dur);
    const buf = AE._audio.createBuffer(1, len, AE._audio.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = AE._audio.createBufferSource();
    src.buffer = buf;
    const g = AE._audio.createGain();
    g.gain.value = gain;
    src.connect(g); g.connect(AE._audio.destination);
    src.start(t0);
  } catch (e) { /* ignore */ }
}

AE.soundKick = function (strength) { tone(120 + strength * 60, 0.09, 'sine', 0.12 * strength, 0); };
AE.soundWhistle = function (blasts) {
  for (let i = 0; i < blasts; i++) tone(2350, i === blasts - 1 ? 0.5 : 0.16, 'square', 0.05, i * 0.28);
};
AE.soundGoal = function () {
  noiseBurst(1.4, 0.20, 0);
  tone(523, 0.16, 'triangle', 0.10, 0);
  tone(659, 0.16, 'triangle', 0.10, 0.14);
  tone(784, 0.3, 'triangle', 0.12, 0.28);
};
