// Procedural sound design for Aqua Slash: pool ambience, cinematic music bed and SFX.
// Everything is synthesised with the Web Audio API (no audio files needed).

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// C – Am – F – G progression (MIDI roots) with pentatonic arpeggios
const CHORDS: { root: number; notes: number[] }[] = [
  { root: 48, notes: [60, 64, 67, 72, 76, 72, 67, 64] },
  { root: 45, notes: [57, 60, 64, 69, 72, 69, 64, 60] },
  { root: 41, notes: [57, 60, 65, 69, 72, 69, 65, 60] },
  { root: 43, notes: [59, 62, 67, 71, 74, 71, 67, 62] },
];

export class AquaAudio {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  musicGain: GainNode | null = null;
  sfxGain: GainNode | null = null;
  dest: MediaStreamAudioDestinationNode | null = null;
  muted = false;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private noise: AudioBuffer | null = null;
  private lastSplash = 0;

  async start() {
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(ctx.destination);
      this.dest = ctx.createMediaStreamDestination();
      this.master.connect(this.dest);
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.musicGain.connect(this.master);
      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = 0.7;
      this.sfxGain.connect(this.master);

      // noise buffer
      const len = ctx.sampleRate * 2;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

      this.startAmbience();
      this.nextTime = ctx.currentTime + 0.1;
      this.step = 0;
      this.timer = window.setInterval(() => this.schedule(), 100);
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  async pause() {
    if (this.ctx && this.ctx.state === "running") await this.ctx.suspend();
  }
  async resume() {
    if (this.ctx && this.ctx.state === "suspended") await this.ctx.resume();
  }

  stop() {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    this.ctx?.close();
    this.ctx = null;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05);
  }

  private startAmbience() {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 700;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.18;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.master!);
    src.start();
    lfo.start();
    // distant birds / pool-party shimmer
    const sh = ctx.createBufferSource();
    sh.buffer = this.noise;
    sh.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 4200;
    bp.Q.value = 0.8;
    const g2 = ctx.createGain();
    g2.gain.value = 0.008;
    sh.connect(bp);
    bp.connect(g2);
    g2.connect(this.master!);
    sh.start();
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    const stepDur = 60 / 100 / 2; // 100 bpm eighth notes
    while (this.nextTime < ctx.currentTime + 0.35) {
      const bar = Math.floor(this.step / 8) % CHORDS.length;
      const idx = this.step % 8;
      const chord = CHORDS[bar];
      if (idx === 0) {
        this.pad(chord, this.nextTime, stepDur * 8);
        this.tone(NOTE(chord.root - 12), this.nextTime, stepDur * 3, "sine", 0.5);
      }
      if (idx === 4) this.tone(NOTE(chord.root - 12), this.nextTime, stepDur * 2, "sine", 0.3);
      this.tone(NOTE(chord.notes[idx]), this.nextTime, stepDur * 1.6, "triangle", idx % 2 ? 0.16 : 0.24);
      this.nextTime += stepDur;
      this.step++;
    }
  }

  private pad(chord: { root: number; notes: number[] }, t: number, dur: number) {
    for (const n of [chord.notes[0], chord.notes[1], chord.notes[2]]) {
      this.tone(NOTE(n - 12), t, dur, "sawtooth", 0.05, 0.6, 700);
    }
  }

  private tone(freq: number, t: number, dur: number, type: OscillatorType, vol: number, attack = 0.01, lp = 3500) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = lp;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f);
    f.connect(g);
    g.connect(this.musicGain!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private burst(freq: number, q: number, dur: number, vol: number, type: BiquadFilterType = "bandpass") {
    const ctx = this.ctx;
    if (!ctx || !this.noise) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    s.playbackRate.value = 0.8 + Math.random() * 0.5;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.sfxGain!);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }

  splash(power = 0.5) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.currentTime - this.lastSplash < 0.12) return;
    this.lastSplash = ctx.currentTime;
    this.burst(1400 + Math.random() * 900, 0.7, 0.25 + power * 0.25, 0.25 + power * 0.35);
    this.burst(400, 0.5, 0.4, 0.15 * power, "lowpass");
  }
  bigSplash() {
    this.burst(900, 0.5, 0.9, 0.9);
    this.burst(250, 0.4, 1.0, 0.7, "lowpass");
  }
  whoosh() {
    const ctx = this.ctx;
    if (!ctx) return;
    this.burst(1800, 1.2, 0.5, 0.3);
  }
  whistle() {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(2900, t + i * 0.28);
      o.frequency.linearRampToValueAtTime(3150, t + i * 0.28 + 0.22);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 38;
      const lg = ctx.createGain();
      lg.gain.value = 60;
      lfo.connect(lg);
      lg.connect(o.frequency);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t + i * 0.28);
      g.gain.linearRampToValueAtTime(0.25, t + i * 0.28 + 0.02);
      g.gain.linearRampToValueAtTime(0, t + i * 0.28 + 0.24);
      o.connect(g);
      g.connect(this.sfxGain!);
      o.start(t + i * 0.28);
      lfo.start(t + i * 0.28);
      o.stop(t + i * 0.28 + 0.3);
      lfo.stop(t + i * 0.28 + 0.3);
    }
  }
  ding() {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    [880, 1318].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + i * 0.1);
      g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.1 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.1 + 0.8);
      o.connect(g);
      g.connect(this.sfxGain!);
      o.start(t + i * 0.1);
      o.stop(t + i * 0.1 + 0.9);
    });
  }
  beep() {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = "square";
    o.frequency.value = 1000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g);
    g.connect(this.sfxGain!);
    o.start(t);
    o.stop(t + 0.2);
  }
  sweep() {
    // rising water-wave sweep for the logo
    const ctx = this.ctx;
    if (!ctx || !this.noise) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(3200, t + 1.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    s.connect(f);
    f.connect(g);
    g.connect(this.sfxGain!);
    s.start(t);
    s.stop(t + 2);
  }
}
