// screamer.js — sustos a pantalla completa: el Quinto con la burbuja de chat abierta como boca.
// Respeta las opciones: sin screamers = sólo estática suave; sin destellos = fundido a negro.
import { Audio } from './audio.js';

const FR = ['hola', 'jajsjs', 'abran', 'somos 5', '3:33', 'escribiendo…', 'visto ✓', 'BURRO', 'jijo', 'literal'];

export const Scare = {
  redAmt: 0, staticAmt: 0, busy: false, opts: { screamers: true, flashes: true },
  setOptions(o) { this.opts = o; },
  glitch() { this.staticAmt = 0.5; Audio.staticBurst(0.25, 0.2); fade(this, 'staticAmt', 0.4); },
  play(e, G) {
    const fake = !!e.fake;
    if (!this.opts.screamers) { Audio.staticBurst(0.6, 0.25); this.staticAmt = 0.35; fade(this, 'staticAmt', 0.8); G?.hud?.toast('(susto omitido)'); return; }
    if (this.busy) return; this.busy = true;
    const cv = document.getElementById('scare'); const ctx = cv.getContext('2d');
    cv.width = innerWidth; cv.height = innerHeight; cv.classList.add('on');
    const blk = document.getElementById('blackout');
    const dur = fake ? 1.0 : 1.4; const t0 = performance.now();
    if (!fake) { Audio.screamer(false); try { navigator.vibrate?.([300, 60, 300, 60, 500]); } catch { } if (G) G.shake = 1.4; }
    else { Audio.whisper(0.8, 0.35); Audio.screamer(true); try { navigator.vibrate?.(120); } catch { } }
    const frame = () => {
      const t = (performance.now() - t0) / 1000; const k = t / dur;
      if (k >= 1) {
        cv.classList.remove('on'); this.busy = false; cv.style.transform = '';
        if (!this.opts.flashes && !fake) { blk.classList.add('on'); setTimeout(() => blk.classList.remove('on'), 500); }
        return;
      }
      // falso: se acerca y desaparece de golpe a la mitad
      if (fake && k > 0.55) { ctx.clearRect(0, 0, cv.width, cv.height); requestAnimationFrame(frame); return; }
      const scale = fake ? 0.25 + k * 1.2 : 0.9 + Math.min(1, k * 4) * 0.6 + Math.sin(t * 60) * 0.03;
      draw(ctx, cv.width, cv.height, t, scale, fake ? k * 0.6 : Math.min(1, k * 3));
      if (!fake) {
        cv.style.transform = `translate(${(Math.random() - 0.5) * 30}px,${(Math.random() - 0.5) * 30}px)`;
        if (this.opts.flashes) this.redAmt = Math.max(0, 0.6 - k * 0.6) * (Math.random() < 0.5 ? 1 : 0.4);
        else this.redAmt = 0;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    if (!fake) setTimeout(() => { this.redAmt = 0; }, dur * 1000 + 50);
  },
};

function fade(obj, key, secs) { const v0 = obj[key], t0 = performance.now(); const f = () => { const k = (performance.now() - t0) / 1000 / secs; obj[key] = Math.max(0, v0 * (1 - k)); if (k < 1) requestAnimationFrame(f); }; f(); }

// Dibuja la cara del Quinto: cuerpo negro, burbuja de chat enorme con una boca dentada abierta.
function draw(g, w, h, t, s, open) {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  // ruido de fondo
  for (let i = 0; i < 300; i++) { const v = Math.random() * 80 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 30, 1 + Math.random() * 2); }
  const cx = w / 2 + (Math.random() - 0.5) * 12 * s, cy = h * 0.48 + (Math.random() - 0.5) * 12 * s;
  const R = Math.min(w, h) * 0.42 * s;
  // fragmentos de mensajes alrededor (el cuerpo)
  g.font = `${Math.max(12, R * 0.09) | 0}px "Courier New", monospace`; g.textAlign = 'center';
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2 + t * 2, rr = R * (1.15 + Math.sin(i * 7 + t * 9) * 0.15);
    g.fillStyle = i % 3 ? '#1c2a22' : '#2a1414'; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.8 + R * 0.4;
    g.fillRect(x - 40, y - 12, 80, 22); g.fillStyle = '#bfe3cf'; g.fillText(FR[i % FR.length], x, y + 5);
  }
  // burbuja
  g.fillStyle = '#e9efe9'; roundRect(g, cx - R * 1.25, cy - R * 0.85, R * 2.5, R * 1.7, R * 0.45); g.fill();
  g.beginPath(); g.moveTo(cx - R * 0.9, cy + R * 0.7); g.lineTo(cx - R * 1.35, cy + R * 1.25); g.lineTo(cx - R * 0.4, cy + R * 0.82); g.fill();
  // tres puntitos como ojos, temblando
  g.fillStyle = '#111';
  for (let i = 0; i < 3; i++) { const r = R * 0.09 * (0.7 + 0.5 * Math.abs(Math.sin(t * 25 + i))); g.beginPath(); g.arc(cx + (i - 1) * R * 0.45 + (Math.random() - 0.5) * 6, cy - R * 0.42, r, 0, 7); g.fill(); }
  // boca dentada que se abre
  const mw = R * 1.6, mh = R * 0.95 * open;
  g.save(); g.beginPath();
  const N = 18;
  for (let i = 0; i <= N; i++) { const a = Math.PI + i / N * Math.PI; const j = i % 2 ? 0.82 : 1; g.lineTo(cx + Math.cos(a) * mw / 2 * j, cy + 0.05 * R + Math.sin(a) * mh * 0.35 * j); }
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI; const j = i % 2 ? 0.8 : 1; g.lineTo(cx + Math.cos(a) * mw / 2 * j, cy + 0.05 * R + Math.sin(a) * mh * j); }
  g.closePath();
  const gr = g.createRadialGradient(cx, cy + R * 0.3, 2, cx, cy + R * 0.3, mw / 1.5); gr.addColorStop(0, '#5a0000'); gr.addColorStop(0.5, '#140000'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fill(); g.restore();
  // texto "escribiendo…" y líneas de estática
  g.fillStyle = '#c00'; g.font = `bold ${R * 0.12 | 0}px "Courier New", monospace`; g.fillText('████████ está escribiendo…', cx, cy - R * 1.0);
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; g.fillRect(0, Math.random() * h, w, 2 + Math.random() * 8); }
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
