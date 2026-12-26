// Subtle synthesized sounds — no audio files required.
import { useSyncExternalStore } from 'react';

let ctx: AudioContext | null = null;
let enabled = (() => {
  try {
    return localStorage.getItem('aquaslash-sound') !== 'off';
  } catch {
    return true;
  }
})();
const soundListeners = new Set<() => void>();

export function getSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(v: boolean) {
  if (enabled === v) return;
  enabled = v;
  try {
    localStorage.setItem('aquaslash-sound', v ? 'on' : 'off');
  } catch {
    /* ignore */
  }
  soundListeners.forEach((f) => f());
}

/** One shared Sound ON/OFF for Glass, Pool and the whole app. */
export function useSoundOn() {
  return useSyncExternalStore(
    (fn) => {
      soundListeners.add(fn);
      return () => soundListeners.delete(fn);
    },
    () => enabled,
    () => enabled,
  );
}

function ac(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new C();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freqA: number, freqB: number, start: number, dur: number, vol = 0.12, type: OscillatorType = 'sine') {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freqA, t);
  o.frequency.exponentialRampToValueAtTime(freqB, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur: number, freq: number, vol = 0.12, start = 0) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + start;
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(freq * 0.4, t + dur);
  f.Q.value = 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

export const sfx = {
  drop() {
    tone(1400, 380, 0, 0.12, 0.13);
    tone(380, 900, 0.1, 0.12, 0.08);
  },
  splash() {
    noise(0.45, 1800, 0.1);
  },
  bubbles() {
    for (let i = 0; i < 5; i++) {
      const f = 380 + Math.random() * 500;
      tone(f, f * 1.9, i * 0.07 + Math.random() * 0.03, 0.06, 0.04);
    }
  },
  click() {
    tone(900, 700, 0, 0.05, 0.04, 'triangle');
  },
  success() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, f * 1.01, i * 0.11, 0.35, 0.08, 'triangle'));
  },
  celebrate() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f * 1.01, i * 0.1, 0.45, 0.08, 'triangle'));
    [1568, 2093].forEach((f, i) => tone(f, f * 0.98, 0.6 + i * 0.12, 0.5, 0.05, 'sine'));
    noise(0.6, 2500, 0.04, 0.55);
  },
  /** Soft powdery snow puff + tiny frosty crystal chime on Taps 1–9. */
  snowTap(level = 0.3) {
    const lvl = Math.max(0.1, Math.min(1, level));
    noise(0.18 + lvl * 0.14, 1900 + lvl * 900, 0.045 + lvl * 0.055);
    tone(2400 + Math.random() * 900, 3200 + Math.random() * 900, 0.015, 0.12, 0.018 + lvl * 0.014, 'sine');
    if (lvl >= 0.6) {
      tone(1900 + Math.random() * 500, 2500 + Math.random() * 600, 0.06, 0.14, 0.016, 'sine');
    }
  },
  /** Heavy billowing snow blanket rush when hitting Tap 10 (100% Whiteout). */
  snowWhiteout() {
    noise(0.85, 1100, 0.15, 0);
    noise(0.65, 2400, 0.06, 0.08);
    tone(190, 62, 0, 0.55, 0.11, 'sine');
  },
  /** Shimmering crystalline freeze sweep when snow turns into Antarctic ice river. */
  iceFreeze() {
    tone(240, 145, 0, 0.85, 0.055, 'triangle');
    [1318, 1760, 2349, 2793, 3520, 4186].forEach((f, i) => {
      tone(f, f * 1.03, i * 0.11 + 0.04, 0.42, 0.028, 'sine');
    });
    noise(0.9, 3600, 0.045, 0.05);
  },
  /** Crisp realistic ice crack & glass-like crystal shard tinkles. */
  iceCrack(isSwipe = false) {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    // Sharp brittle snap transient
    const snapDur = isSwipe ? 0.045 : 0.095;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * snapDur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.2);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const hp = c.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(isSwipe ? 3800 : 2900, t);
    hp.Q.value = isSwipe ? 2.4 : 1.6;
    const g = c.createGain();
    g.gain.setValueAtTime(isSwipe ? 0.08 : 0.19, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + snapDur);
    src.connect(hp).connect(g).connect(c.destination);
    src.start(t);

    // Subtle deep glacial fracture thump on full tap
    if (!isSwipe) {
      tone(195, 72, 0, 0.14, 0.085, 'triangle');
    }

    // Random brittle ice shard tinkles
    const tinkles = isSwipe ? 2 : 5;
    for (let i = 0; i < tinkles; i++) {
      const f = 1900 + Math.random() * 3200;
      tone(f, f * (0.94 + Math.random() * 0.12), i * 0.028 + Math.random() * 0.025, 0.11 + Math.random() * 0.12, isSwipe ? 0.018 : 0.032, 'sine');
    }
  },
  /** Big cascading glacial shatter sound when clearing / melting all ice. */
  iceShatter() {
    this.iceCrack(false);
    noise(0.55, 3400, 0.09, 0.04);
    for (let i = 0; i < 8; i++) {
      const f = 4400 - i * 320 + Math.random() * 420;
      tone(f, f * 0.88, 0.05 + i * 0.045, 0.2, 0.03, 'sine');
    }
  },
};

// Gentle looping falling-snow / winter wind ambience bed (singleton, respects mute toggle)
let snowWindNodes: { src: AudioBufferSourceNode; lfo: OscillatorNode; gain: GainNode } | null = null;

export function setSnowWindLevel(intensity: number) {
  const level = Math.max(0, Math.min(1, intensity));
  if (level <= 0 || !enabled) {
    stopSnowWind();
    return;
  }
  const c = ac();
  if (!c) return;
  const targetGain = 0.018 + level * 0.068;

  if (!snowWindNodes) {
    const dur = 2.5;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    // Soft pink-ish filtered noise for airy falling snow & winter breeze
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      d[i] = (b0 + b1 + b2 + white * 0.14) * 0.55;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 680 + level * 520;
    filter.Q.value = 0.7;

    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    lfo.frequency.value = 0.18;
    lfoGain.gain.value = 280;
    lfo.connect(lfoGain).connect(filter.frequency);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, c.currentTime);
    gain.gain.linearRampToValueAtTime(targetGain, c.currentTime + 0.35);

    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
    lfo.start();
    snowWindNodes = { src, lfo, gain };
  } else {
    snowWindNodes.gain.gain.cancelScheduledValues(c.currentTime);
    snowWindNodes.gain.gain.linearRampToValueAtTime(targetGain, c.currentTime + 0.25);
  }
}

export function stopSnowWind() {
  if (!snowWindNodes) return;
  const nodes = snowWindNodes;
  snowWindNodes = null;
  try {
    if (ctx) {
      nodes.gain.gain.cancelScheduledValues(ctx.currentTime);
      nodes.gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
      nodes.src.stop(ctx.currentTime + 0.25);
      nodes.lfo.stop(ctx.currentTime + 0.25);
    } else {
      nodes.src.stop();
      nodes.lfo.stop();
    }
  } catch {
    /* ignore already-stopped nodes */
  }
}
