type Wave = OscillatorType;

class Sfx {
  ctx: AudioContext | null = null;
  enabled = true;
  alarmTimer: number | null = null;

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  setEnabled(v: boolean) {
    this.enabled = v;
    if (!v) this.stopAlarm();
  }

  tone(freq: number, dur: number, type: Wave = 'sine', vol = 0.12, slideTo?: number, delay = 0) {
    if (!this.enabled) return;
    const c = this.ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  noise(dur: number, vol = 0.1, freq = 1200, delay = 0) {
    if (!this.enabled) return;
    const c = this.ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination);
    src.start(t0);
  }

  play(name: string) {
    switch (name) {
      case 'ok':
        this.tone(660, 0.12, 'triangle', 0.14);
        this.tone(880, 0.16, 'triangle', 0.14, undefined, 0.1);
        this.tone(1175, 0.22, 'triangle', 0.12, undefined, 0.2);
        break;
      case 'pickup':
        this.tone(520, 0.1, 'square', 0.08, 900);
        this.tone(900, 0.12, 'square', 0.08, undefined, 0.09);
        break;
      case 'jump':
        this.tone(300, 0.16, 'sine', 0.1, 600);
        break;
      case 'wrong':
        this.tone(180, 0.25, 'sawtooth', 0.09, 120);
        break;
      case 'splash':
        this.tone(145, 0.14, 'sine', 0.14, 60);
        this.noise(0.45, 0.22, 2400);
        this.noise(0.3, 0.12, 3600, 0.1);
        this.tone(420, 0.08, 'sine', 0.06, 780, 0.15);
        this.tone(560, 0.07, 'sine', 0.05, 920, 0.23);
        break;
      case 'bubble':
        this.tone(240 + Math.random() * 90, 0.07, 'sine', 0.08, 560);
        this.tone(320 + Math.random() * 90, 0.06, 'sine', 0.06, 680, 0.07);
        break;
      case 'water':
        this.noise(0.24, 0.14, 1500);
        this.tone(340, 0.09, 'sine', 0.06, 520, 0.04);
        break;
      case 'throw':
        this.noise(0.35, 0.1, 2600);
        this.tone(400, 0.3, 'sine', 0.05, 200);
        break;
      case 'whistle':
        this.tone(2300, 0.5, 'sine', 0.09);
        this.tone(2500, 0.4, 'sine', 0.07, undefined, 0.15);
        break;
      case 'win':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.14, undefined, i * 0.12));
        break;
      case 'beep':
        this.tone(1000, 0.09, 'square', 0.06);
        break;
      case 'click':
        this.tone(700, 0.05, 'square', 0.05);
        break;
      case 'ding':
        this.tone(1400, 0.4, 'sine', 0.1);
        break;
      case 'inhale':
        this.noise(1.6, 0.04, 900);
        break;
      case 'exhale':
        this.noise(2.2, 0.035, 700);
        break;
      default:
        break;
    }
  }

  startAlarm() {
    this.stopAlarm();
    if (!this.enabled) return;
    let hi = false;
    const tick = () => {
      this.tone(hi ? 880 : 640, 0.34, 'square', 0.05);
      hi = !hi;
    };
    tick();
    this.alarmTimer = window.setInterval(tick, 380);
  }

  stopAlarm() {
    if (this.alarmTimer !== null) {
      clearInterval(this.alarmTimer);
      this.alarmTimer = null;
    }
  }
}

export const sfx = new Sfx();
