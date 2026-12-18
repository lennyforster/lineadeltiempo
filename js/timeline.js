// Línea de tiempo con zoom y arrastre, dibujada en <canvas>.
// Tiempo en años astronómicos (ver time.js). Escala: ppy = píxeles por año.
import { CONFIG, ERAS } from "./config.js?v=20261218c";
import { formatYear, formatT, MONTHS } from "./time.js?v=20261218c";
import { sound } from "./audio.js?v=20261218c";

const STEPS = [1000, 500, 100, 50, 10, 5, 1, 1 / 12];
const MAX_PPY = 3200; // ≈ 265 px por mes
const LABEL_MIN_PX = 60;
const EDGE_PAD = 44; // margen (px) a cada lado en la vista completa, para que se lean las etiquetas de los extremos (ej. 2000)
const MINOR_MIN_PX = 9;
// Colores por defecto; se pisan con variables CSS (--tl-*) en el <canvas> para poder cambiar el estilo sin tocar JS.
const COLORS = {
  ink: "#3b2614",
  inkSoft: "rgba(59,38,20,.55)",
  inkFaint: "rgba(59,38,20,.22)",
  guess: "#a3341f",
  answer: "#2f6b3a",
  gap: "rgba(163,52,31,.13)",
  span: "rgba(47,107,58,.16)",
  bubbleBg: "rgba(59,38,20,.78)",
  bubbleInk: "#f6ead2",
  pinInk: "#fff8ea",
  font: "Inter, system-ui, sans-serif",
  display: "'Cormorant Garamond', Georgia, serif",
};
function readTheme(el) {
  const cs = getComputedStyle(el);
  const v = (name) => cs.getPropertyValue(name).trim();
  const map = { ink: "--tl-ink", inkSoft: "--tl-ink-soft", inkFaint: "--tl-ink-faint", guess: "--tl-guess", answer: "--tl-answer",
    gap: "--tl-gap", span: "--tl-span", bubbleBg: "--tl-bubble-bg", bubbleInk: "--tl-bubble-ink", pinInk: "--tl-pin-ink", font: "--tl-font", display: "--tl-display" };
  const out = { ...COLORS };
  for (const [k, n] of Object.entries(map)) if (v(n)) out[k] = v(n);
  return out;
}

const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export class Timeline {
  constructor(canvas, { onPlace } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onPlace = onPlace;
    this.start = CONFIG.timelineStart;
    this.end = CONFIG.timelineEnd;
    this.center = (this.start + this.end) / 2;
    this.ppy = 0.1;
    this.guess = null;
    this.answer = null;
    this.locked = false;
    this.hoverX = null;
    this.pointers = new Map();
    this.velocity = 0;
    this.anim = null;
    this._lastTickIdx = null;
    this._lastZoomBucket = null;
    this._lastLevel = null;
    this.insets = { top: 0, bottom: 0 };
    this.home = null;
    this.lastMouseX = null; // rango [a, b] de la vista inicial (null = todo)
    this.theme = readTheme(canvas);

    this._resize = this._resize.bind(this);
    this._frame = this._frame.bind(this);
    new ResizeObserver(this._resize).observe(canvas.parentElement);
    this._bind();
    this._resize();
    this.reset(false);
  }

  // ---------- API pública ----------
  /** Espacio ocupado por paneles flotantes arriba/abajo (px), para ubicar el eje en la zona libre. */
  setInsets(top, bottom) {
    this.insets = { top, bottom };
    this.requestDraw();
  }
  /** Vuelve a medir el lienzo (por ejemplo, al mostrar la pantalla de juego). */
  refresh() {
    this._resize();
  }
  refreshTheme() {
    this.theme = readTheme(this.canvas);
    this.requestDraw();
  }

  reset(animated = true) {
    this.guess = null;
    this.answer = null;
    this.answerSpan = null;
    this.locked = false;
    const [a, b] = this._homeRange();
    this._setView((a + b) / 2, Math.max(1, this.w - 2 * EDGE_PAD) / (b - a), animated);
  }

  /** Rango que muestra la vista inicial de cada ronda. Se puede ir más atrás con zoom o arrastrando. */
  setHome(a, b) {
    this.home = a === null ? null : [Math.max(this.start, a), Math.min(this.end, b)];
  }

  /** Muestra toda la línea, de 3000 a.C. a hoy. */
  showAll() {
    this._setView((this.start + this.end) / 2, this.minPpy, true, 500);
  }

  _homeRange() {
    return this.home && this.home[1] - this.home[0] > 1 ? this.home : [this.start, this.end];
  }

  setGuess(t) {
    this.guess = this._clampT(t);
    this.requestDraw();
  }

  /** Muestra la respuesta y encuadra ambas marcas. */
  reveal(answerT, answerSpan = null) {
    this.answer = answerT;
    this.answerSpan = answerSpan;
    this.locked = true;
    const pts = [answerT, this.guess, ...(answerSpan || [])];
    const a = Math.min(...pts), b = Math.max(...pts);
    const width = Math.max(b - a, 0.25);
    const ppy = Math.min(MAX_PPY, Math.max(this.minPpy, (this.w * 0.55) / width));
    this._setView((a + b) / 2, ppy, true, 1100);
  }

  zoomBy(factor, anchorX = this.w / 2) {
    this._stopAnim();
    const tAnchor = this.xToT(anchorX);
    const ppy = this._clampPpy(this.ppy * factor);
    this.ppy = ppy;
    this.center = tAnchor - (anchorX - this.w / 2) / ppy;
    this._clampCenter();
    this._afterViewChange();
  }

  /** Zoom animado (botones y teclado), anclado donde estuvo el mouse por última vez, o en tu marca. */
  zoomAnimated(factor) {
    let x = this.lastMouseX;
    if (x == null && this.guess !== null) x = this.tToX(this.guess);
    if (x == null || x < 0 || x > this.w) x = this.w / 2;
    const t = this.xToT(x);
    this._setView(this.center, this._clampPpy(this.ppy * factor), true, 260);
    if (this.anim) this.anim.anchor = { x, t };
  }

  panBy(px) {
    this._stopAnim();
    this.center -= px / this.ppy;
    this._clampCenter();
    this._afterViewChange();
  }

  get minPpy() {
    return Math.max(1, this.w - 2 * EDGE_PAD) / (this.end - this.start);
  }

  /** Nivel de detalle legible para textos de marca. */
  get detail() {
    return this.ppy >= 40 ? "month" : "year";
  }

  xToT(x) {
    return this.center + (x - this.w / 2) / this.ppy;
  }
  tToX(t) {
    return this.w / 2 + (t - this.center) * this.ppy;
  }

  requestDraw() {
    if (!this._raf) this._raf = requestAnimationFrame(this._frame);
  }

  // ---------- Internos ----------
  _clampPpy(p) {
    return Math.min(MAX_PPY, Math.max(this.minPpy, p));
  }
  _clampT(t) {
    return Math.min(this.end, Math.max(this.start, t));
  }
  _clampCenter() {
    if (!Number.isFinite(this.ppy) || this.ppy <= 0) this.ppy = this.minPpy;
    if (!Number.isFinite(this.center)) this.center = (this.start + this.end) / 2;
    const half = Math.max(0, this.w / 2 - EDGE_PAD) / this.ppy;
    const lo = this.start + half, hi = this.end - half;
    this.center = lo > hi ? (this.start + this.end) / 2 : Math.min(hi, Math.max(lo, this.center));
  }

  _setView(center, ppy, animated, dur = 700) {
    ppy = this._clampPpy(ppy);
    if (!animated || !this.w) {
      this.center = center;
      this.ppy = ppy;
      this._clampCenter();
      this._afterViewChange(true);
      return;
    }
    // Interpolamos en espacio logarítmico para que el zoom se sienta natural.
    this.anim = { t0: performance.now(), dur, c0: this.center, c1: center, l0: Math.log(this.ppy), l1: Math.log(ppy) };
    this.requestDraw();
  }

  _stopAnim() {
    this.anim = null;
    this._inertia = null;
    this.velocity = 0;
  }

  _afterViewChange(silent = false) {
    if (!silent) this._sounds();
    this.requestDraw();
  }

  _sounds() {
    const { minor, major } = this._steps();
    const idx = Math.floor(this.center / minor);
    const level = STEPS.indexOf(major);
    const bucket = Math.floor(Math.log(this.ppy) / 0.09);
    // Un solo tipo de "tac" (liviano) para scroll y zoom: el tac grave de las marcas principales se sacó a pedido.
    if (this._lastLevel !== null && level !== this._lastLevel) sound.tick();
    else if (this._lastTickIdx !== null && idx !== this._lastTickIdx && this._lastLevel === level) {
      sound.tick();
    } else if (this._lastZoomBucket !== null && bucket !== this._lastZoomBucket) sound.tick(false);
    this._lastTickIdx = idx;
    this._lastLevel = level;
    this._lastZoomBucket = bucket;
  }

  _isMultiple(p, step) {
    if (step < 1) return Math.abs(p * 12 - Math.round(p * 12)) < 1e-6;
    const r = Math.round(p);
    if (Math.abs(p - r) > 1e-6) return false;
    const display = r > 0 ? r : r - 1; // año histórico
    return display % step === 0;
  }

  _resize() {
    const parent = this.canvas.parentElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = parent.clientWidth, h = parent.clientHeight;
    const oldMin = this.w ? this.minPpy : null;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = w + "px";
    this.canvas.style.height = h + "px";
    if (oldMin !== null && Math.abs(this.ppy - oldMin) < 1e-9) this.ppy = this.minPpy;
    this.ppy = this._clampPpy(this.ppy);
    this._clampCenter();
    this._draw();
  }

  _bind() {
    const c = this.canvas;
    c.addEventListener("wheel", (e) => {
      e.preventDefault();
      sound.unlock();
      const rect = c.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      const dx = e.deltaX * scale, dy = e.deltaY * scale;
      if (!e.ctrlKey && Math.abs(dx) > Math.abs(dy)) {
        this.panBy(-dx);
      } else if (e.shiftKey) {
        this.panBy(-dy);
      } else {
        const k = e.ctrlKey ? 0.012 : 0.0022; // pellizco de trackpad viene con ctrlKey
        this.zoomBy(Math.exp(-dy * k), x);
      }
    }, { passive: false });

    c.addEventListener("pointerdown", (e) => {
      sound.unlock();
      c.setPointerCapture(e.pointerId);
      this._stopAnim();
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), lastT: performance.now() });
      if (this.pointers.size === 2) this._pinch = this._pinchState();
    });
    c.addEventListener("pointermove", (e) => {
      const rect = c.getBoundingClientRect();
      if (e.pointerType === "mouse") {
        this.hoverX = e.clientX - rect.left;
        this.lastMouseX = this.hoverX;
        this.requestDraw();
      }
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const now = performance.now();
      if (this.pointers.size === 1) {
        const dx = e.clientX - p.x;
        const dt = Math.max(1, now - p.lastT);
        this.velocity = 0.8 * (dx / dt) + 0.2 * this.velocity;
        this.panBy(dx);
      }
      p.x = e.clientX;
      p.y = e.clientY;
      p.lastT = now;
      if (this.pointers.size === 2 && this._pinch) {
        const s = this._pinchState();
        const factor = s.dist / this._pinch.dist;
        this.zoomBy(factor, s.mid - rect.left);
        this.panBy(s.mid - this._pinch.mid);
        this._pinch = s;
      }
    });
    const end = (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const wasPinch = this.pointers.size > 1 || this._pinchEnded;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this._pinch = null;
      this._pinchEnded = this.pointers.size > 0 && wasPinch;
      const moved = Math.hypot(e.clientX - p.x0, e.clientY - p.y0);
      if (e.type === "pointerup" && !wasPinch && moved < 6 && performance.now() - p.t0 < 600) {
        this._place(e);
      } else if (!wasPinch && Math.abs(this.velocity) > 0.05 && performance.now() - p.lastT < 80) {
        this._inertia = { v: this.velocity * 16, last: performance.now() };
        this.requestDraw();
      }
    };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
    c.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") {
        this.hoverX = null;
        this.requestDraw();
      }
    });
  }

  _pinchState() {
    const [a, b] = [...this.pointers.values()];
    return { dist: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), mid: (a.x + b.x) / 2 };
  }

  _place(e) {
    if (this.locked) return;
    const rect = this.canvas.getBoundingClientRect();
    this.setGuess(this.xToT(e.clientX - rect.left));
    sound.knock();
    this.onPlace && this.onPlace(this.guess);
  }

  _frame(now) {
    this._raf = null;
    let again = false;
    if (this.anim) {
      const a = this.anim;
      const k = Math.min(1, (now - a.t0) / a.dur);
      const e = easeInOut(k);
      this.ppy = this._clampPpy(Math.exp(a.l0 + (a.l1 - a.l0) * e));
      this.center = a.anchor ? a.anchor.t - (a.anchor.x - this.w / 2) / this.ppy : a.c0 + (a.c1 - a.c0) * e;
      this._clampCenter();
      this._sounds();
      if (k >= 1) this.anim = null;
      else again = true;
    } else if (this._inertia) {
      const dt = Math.min(48, now - this._inertia.last);
      this._inertia.last = now;
      this.center -= (this._inertia.v * dt) / 16 / this.ppy;
      this._clampCenter();
      this._sounds();
      this._inertia.v *= Math.pow(0.93, dt / 16);
      if (Math.abs(this._inertia.v) < 0.3) this._inertia = null;
      else again = true;
    }
    this._draw();
    if (again) this.requestDraw();
  }

  _steps() {
    let major = STEPS[0];
    for (const s of STEPS) if (s * this.ppy >= LABEL_MIN_PX) major = s;
    let minor = major;
    for (const s of STEPS) if (s <= major && s * this.ppy >= MINOR_MIN_PX) minor = s;
    return { major, minor };
  }

  /** Posiciones de marcas cada `step`, alineadas a años históricos "redondos". */
  _ticks(step, L, R) {
    const out = [];
    if (step < 1) {
      for (let a = Math.floor(L); a <= Math.ceil(R); a++) {
        for (let m = 0; m < 12; m++) {
          const p = a + m / 12;
          if (p >= L && p <= R) out.push(p);
        }
      }
      return out;
    }
    // a.C.: el año histórico -B empieza en la posición astronómica 1-B
    for (let B = Math.max(step, Math.ceil((1 - R) / step) * step); 1 - B >= L; B += step) out.push(1 - B);
    out.reverse();
    // d.C.
    if (step > 1 && L <= 1 && R >= 1) out.push(1); // inicio de la era: "1 d.C."
    for (let d = Math.max(step, Math.ceil(L / step) * step); d <= R; d += step) out.push(d);
    return out;
  }

  _draw() {
    const { ctx, w, h, dpr } = this;
    if (!w) return;
    const C = this.theme;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const L = this.xToT(-20), R = this.xToT(w + 20);
    const free = Math.max(120, h - this.insets.top - this.insets.bottom);
    const axisY = Math.round(this.insets.top + free * 0.55);
    this.axisY = axisY;

    // Bandas de épocas
    // Las sombras ocupan la zona libre entre la tarjeta y el panel inferior (no cruzan el texto)
    const bandH = Math.min(axisY - 120, this.insets.top + 12);
    const zoneH = Math.max(axisY + 80, h - this.insets.bottom - 12) - bandH;
    const bandY = axisY + 50, bandHt = 16;
    ctx.font = `500 10px ${C.font}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    if ("letterSpacing" in ctx) ctx.letterSpacing = "1.5px";
    ctx.fillStyle = C.inkFaint;
    ctx.fillRect(0, bandY + bandHt, w, 1);
    for (const era of ERAS) {
      const x0 = Math.max(0, this.tToX(Math.max(era.from, this.start)));
      const x1 = Math.min(w, this.tToX(Math.min(era.to, this.end)));
      if (x1 <= x0) continue;
      // Corchete fino: marca vertical al inicio de cada época y nombre al lado
      ctx.fillStyle = C.inkSoft;
      ctx.fillRect(Math.round(x0), bandY, 1, bandHt + 1);
      const label = era.name.toUpperCase();
      const tw = ctx.measureText(label).width;
      if (x1 - x0 > tw + 18) {
        ctx.fillText(label, Math.round(x0) + 8, bandY + bandHt / 2 + 1);
      }
    }
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";

    // Brecha entre marca y respuesta
    if (this.guess !== null && this.answer !== null) {
      // Hasta el borde más cercano del período real (si lo hay)
      let target = this.answer;
      if (this.answerSpan) target = Math.min(Math.max(this.guess, this.answerSpan[0]), this.answerSpan[1]);
      const xa = this.tToX(this.guess), xb = this.tToX(target);
      ctx.fillStyle = C.gap;
      ctx.fillRect(Math.min(xa, xb), bandH, Math.abs(xb - xa), zoneH);
    }

    // Escala actual, como marca de agua
    {
      const { major: mj } = this._steps();
      const name = mj >= 1000 ? "Milenios" : mj >= 50 ? "Siglos" : mj >= 5 ? "Décadas" : mj >= 1 ? "Años" : "Meses";
      ctx.font = `italic 600 22px ${C.display}`;
      ctx.fillStyle = C.inkFaint;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(name, 16, axisY - 64);
      // Aviso de que hay más historia a la izquierda (cuando no se ve el comienzo)
      if (mj >= 1 && this.xToT(0) > this.start + 1) {
        ctx.font = `500 11px ${C.font}`;
        ctx.fillStyle = C.inkSoft;
        ctx.fillText("← MÁS ATRÁS", 16, axisY - 34);
      }
    }

    // Período real (año o mes completo) cuando la fecha no es un día exacto
    if (this.answer !== null && this.answerSpan) {
      const x0 = this.tToX(this.answerSpan[0]), x1 = this.tToX(this.answerSpan[1]);
      if (x1 - x0 >= 3) {
        ctx.fillStyle = C.span;
        ctx.fillRect(x0, bandH, x1 - x0, zoneH);
        ctx.fillStyle = C.answer;
        ctx.fillRect(x0, bandH, 1.5, zoneH);
        ctx.fillRect(x1 - 1.5, bandH, 1.5, zoneH);
      }
    }

    // Eje
    ctx.fillStyle = C.ink;
    ctx.fillRect(0, axisY, w, 2);

    // Marcas
    const { major, minor } = this._steps();
    const levels = STEPS.filter((s) => s <= major && s >= minor);
    const ticks = this._ticks(minor, L, R);
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (const p of ticks) {
      const x = Math.round(this.tToX(p)) + 0.5;
      let rank = 0; // 0 = menor
      for (let i = 0; i < levels.length; i++) if (this._isMultiple(p, levels[i])) { rank = levels.length - 1 - i; break; }
      const isMajor = this._isMultiple(p, major) || (p === 1 && major >= 1);
      const len = isMajor ? 26 : 7 + Math.min(rank, 3) * 5;
      ctx.strokeStyle = isMajor ? C.ink : C.inkSoft;
      ctx.lineWidth = isMajor ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(x, axisY - len);
      ctx.lineTo(x, axisY);
      ctx.stroke();
      if (isMajor) {
        ctx.fillStyle = C.ink;
        if (major < 1) {
          const a = Math.floor(p + 1e-9);
          const m = Math.round((p - a) * 12) % 12;
          ctx.font = m === 0 ? `700 13px ${C.font}` : `500 12px ${C.font}`;
          this._label(m === 0 ? formatYear(a) : MONTHS[m], x, axisY + 9);
        } else {
          ctx.font = `600 13px ${C.font}`;
          this._label(p === 1 && major > 1 ? "1 d.C." : formatYear(Math.round(p)), x, axisY + 9);
        }
      }
    }
    // Con zoom a nivel de meses, mostramos el año de contexto a la izquierda.
    if (major < 1) {
      ctx.font = `700 12px ${C.font}`;
      ctx.textAlign = "left";
      ctx.fillStyle = C.inkSoft;
      ctx.fillText(formatYear(Math.floor(this.xToT(16))), 16, axisY - 36);
    }

    // Línea guía bajo el mouse
    if (this.hoverX !== null && !this.locked && this.pointers.size === 0) {
      const x = Math.round(this.hoverX) + 0.5;
      ctx.strokeStyle = C.inkFaint;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(x, bandH);
      ctx.lineTo(x, bandH + zoneH);
      ctx.stroke();
      ctx.setLineDash([]);
      this._bubble(x, axisY + 34, formatT(this.xToT(this.hoverX), this.detail), C.bubbleBg, C.bubbleInk, 11);
    }

    if (this.answer !== null) this._pin(this.answer, axisY, C.answer, "Real", axisY - 104);
    if (this.guess !== null) this._pin(this.guess, axisY, C.guess, this.answer !== null ? "Tu marca" : formatT(this.guess, this.detail), this.answer !== null ? axisY - 72 : axisY - 88);
  }

  _label(text, x, y) {
    const tw = this.ctx.measureText(text).width;
    if (x - tw / 2 < 2 || x + tw / 2 > this.w - 2) return; // no cortar textos en los bordes
    this.ctx.fillText(text, x, y);
  }

  _pin(t, axisY, color, label, labelY) {
    const { ctx } = this;
    const x = this.tToX(t);
    if (x < -40 || x > this.w + 40) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, labelY);
    ctx.lineTo(x, axisY + 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, axisY + 1, 5, 0, Math.PI * 2);
    ctx.fill();
    this._bubble(x, labelY, label, color, this.theme.pinInk, 12);
  }

  _bubble(x, y, text, bg, fg, size) {
    const { ctx } = this;
    ctx.font = `700 ${size}px ${this.theme.font}`;
    const tw = ctx.measureText(text).width;
    const pw = tw + 16, ph = size + 10;
    const bx = Math.min(this.w - pw - 4, Math.max(4, x - pw / 2));
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(bx, y - ph / 2, pw, ph, 7);
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + pw / 2, y + 1);
  }
}
