// Sonidos sintetizados con Web Audio (sin archivos): ticks tipo "ruedita" ASMR,
// golpecito de madera al marcar, campanita al revelar y cierre de partida.
const STORAGE_KEY = "sg.sound";

class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = localStorage.getItem(STORAGE_KEY) !== "off";
    this.lastTick = 0;
    this.noise = null;
  }

  /** Debe llamarse dentro de un gesto del usuario (click/tecla/touch). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      // Buffer de ruido reutilizable
      const len = Math.floor(this.ctx.sampleRate * 0.05);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  setEnabled(on) {
    this.enabled = on;
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  }

  get ready() {
    return this.enabled && this.ctx && this.ctx.state === "running";
  }

  /** Tick seco y suave. strong=true para marcas principales (más grave y con cuerpo). */
  tick(strong = false) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (now - this.lastTick < 0.028) return; // evita "metralla" al scrollear rápido
    this.lastTick = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = (strong ? 1900 : 3200) * (0.92 + Math.random() * 0.16);
    bp.Q.value = strong ? 4 : 7;
    const g = this.ctx.createGain();
    const peak = strong ? 0.9 : 0.5;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (strong ? 0.045 : 0.025));
    src.connect(bp).connect(g).connect(this.master);
    src.start(now);
    src.stop(now + 0.06);

    if (strong) this._tone(now, 420, 0.12, 0.035, "sine");
  }

  /** Golpe de madera al clavar la marca. */
  knock() {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    this._tone(now, 180, 0.5, 0.12, "sine", 90);
    this._tone(now, 640, 0.12, 0.05, "triangle");
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.4, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    src.connect(lp).connect(g).connect(this.master);
    src.start(now);
  }

  /** Campanita de revelación; más brillante cuanto mejor el puntaje (0..1). */
  reveal(quality = 0.5) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    const base = 523.25; // Do5
    const notes = quality > 0.8 ? [1, 1.25, 1.5, 2] : quality > 0.4 ? [1, 1.25, 1.5] : [1, 1.2];
    notes.forEach((r, i) => this._bell(now + i * 0.09, base * r, 0.18));
  }

  /** Acorde final de la partida. */
  fanfare() {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((f, i) => this._bell(now + i * 0.12, f, 0.2));
  }

  click() {
    if (!this.ready) return;
    this._tone(this.ctx.currentTime, 900, 0.08, 0.03, "triangle");
  }

  _tone(t, freq, vol, dur, type = "sine", endFreq) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  _bell(t, freq, vol) {
    [1, 2.01, 3.02].forEach((h, i) => {
      const o = this.ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = freq * h;
      const g = this.ctx.createGain();
      const v = vol / (i + 1) / (i + 1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1 / (i + 1));
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 1.2);
    });
  }
}

export const sound = new Sound();
