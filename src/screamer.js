// screamer.js — los sustos (del lado de cada jugador). Lo que más importa es la tensión ANTES.
//  1) AVISO (varía): 'silence' = 5–10 s de silencio casi total, latidos, luces y linterna que fallan;
//     'cut' = suena algo normal (la cumbia del vecino, la tele, una radio, perros) y se corta de golpe;
//     'none' = nada (1 o 2 veces en todo el juego).
//  2) FALSA CALMA (a veces): la tensión baja, no pasa nada… y el susto llega ~10 s después.
//  3) LA PUESTA: cada variante (scares.js) arma la escena en el mundo 3D.
//  4) EL SALTO: menos de 1 s. La cara muy cerca, movimiento brusco con frames salteados, aberración
//     cromática, cámara sacudida, vibración y un golpe de sonido (con limitador: nunca un volumen peligroso).
//  5) DESPUÉS: un segundo de negro y silencio, y la cordura baja mucho.
// Opciones: sin screamers = sólo estática suave; sin destellos = fundidos, sin flashes ni temblor fuerte.
import { Audio } from './audio.js';
import { VARIANTS, CAUGHT, TENSIONS } from './scares.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

export const Scare = {
  redAmt: 0, staticAmt: 0, caAmt: 0, tension: 0, busy: false, opts: { screamers: true, flashes: true },
  setOptions(o) { this.opts = o; },
  glitch() { this.staticAmt = 0.5; Audio.staticBurst(0.25, 0.2); fade(this, 'staticAmt', 0.4); },
  // susto fuerte (o cualquier variante con nombre)
  play(e, G) {
    if (!this.opts.screamers) { this.skipped(e, G); return; }
    if (this.busy) return;
    this.busy = true;
    const V = VARIANTS[e.kind];
    const run = (async () => { await this.prelude(e, G); if (!G.running) return; return V ? V(e, G, this) : this.jump(e, G); })();
    run.catch(err => console.warn(err)).finally(() => { this.endTension(G); this.busy = false; });
  },
  skipped(e, G) { Audio.staticBurst(0.6, 0.2); this.staticAmt = 0.35; fade(this, 'staticAmt', 0.8); G?.hud?.toast('(susto omitido)'); G?.local?.damageSanity(10); },
  // aviso previo + falsa calma
  async prelude(e, G) {
    const w = e.warn || 'silence';
    if (w === 'silence') await this.anticipate(G, 5 + Math.random() * 5);
    else if (w === 'cut') {
      const h = Audio.normal(e.sound || ['cumbia', 'tele', 'radio', 'perros'][(Math.random() * 4) | 0], G.me.x + 6, G.me.z + 4);
      await wait(3500 + Math.random() * 2500); h?.stop(); // se corta de golpe…
      await this.anticipate(G, 2 + Math.random() * 2); // …y queda el silencio
    }
    if (e.calm) { this.endTension(G); await wait(9000 + Math.random() * 3000); }
  },
  // silencio casi total: sólo latidos; las luces parpadean y la linterna titila
  async anticipate(G, secs) { this.tension = 1; Audio.duck(true); if (G) G.forceHeart = 0.85; await wait(secs * 1000); },
  endTension(G) { if (this.tension) { this.tension = 0; Audio.duck(false); } if (G) G.forceHeart = 0; },
  // te atrapó: susto corto con cara (variantes), no cuenta en el máximo de 2
  caught(G) {
    if (!this.opts.screamers) { this.skipped({}, G); return; }
    if (this.busy) return; this.busy = true;
    const v = CAUGHT[(Math.random() * CAUGHT.length) | 0];
    this.jump({ ...v(G), short: true, dmg: 0 }, G).finally(() => { this.busy = false; });
  },
  // momento de tensión sin cara
  tensionMoment(e, G) { if (this.busy) return; const T = TENSIONS[e.kind]; if (T) T(e, G, this); },
  // EL SALTO. e: { face: null (el Quinto) | personaje (copia mal hecha), short, dmg }
  async jump(e, G) {
    const flashes = this.opts.flashes, short = !!e.short;
    this.endTension(G);
    const cv = document.getElementById('scare'), ctx = cv.getContext('2d');
    cv.width = innerWidth; cv.height = innerHeight; cv.classList.add('on');
    if (!flashes) { cv.style.transition = 'opacity .2s'; cv.style.opacity = 0; requestAnimationFrame(() => { cv.style.opacity = 1; }); }
    const dur = short ? 0.5 : 0.8; const t0 = performance.now();
    Audio.screamer(short ? 'short' : 'full', e.voice);
    try { navigator.vibrate?.(short ? [150, 40, 150] : [250, 50, 350]); } catch { }
    if (G) G.shake = flashes ? (short ? 0.9 : 1.6) : 0.4;
    let scale = 0.9 + Math.random() * 0.2, held = 0;
    await new Promise(res => {
      const frame = () => {
        const t = (performance.now() - t0) / 1000, k = t / dur;
        if (k >= 1) return res();
        // frames salteados: se congela un poquito y salta de golpe
        if (Math.random() < 0.3 && held < 2) { held++; requestAnimationFrame(frame); return; }
        held = 0; if (Math.random() < 0.3) scale += 0.16; scale += 0.02;
        drawFace(ctx, cv.width, cv.height, t, scale, Math.min(1, k * 2.6), e.face, e.style);
        const ca = (flashes ? 16 : 5) * (0.6 + Math.random() * 0.8);
        cv.style.filter = `drop-shadow(${ca}px 0 0 rgba(255,0,40,.75)) drop-shadow(${-ca}px 0 0 rgba(0,255,230,.6))`;
        cv.style.transform = flashes ? `translate(${(Math.random() - 0.5) * 34}px,${(Math.random() - 0.5) * 34}px)` : '';
        this.redAmt = flashes ? Math.max(0, 0.5 - k * 0.5) * (Math.random() < 0.5 ? 1 : 0.4) : 0;
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    cv.classList.remove('on'); cv.style.transform = ''; cv.style.filter = ''; cv.style.opacity = ''; cv.style.transition = ''; this.redAmt = 0;
    // negro total y silencio
    const blk = document.getElementById('blackout'), secs = short ? 0.6 : 1;
    blk.style.transition = flashes ? 'none' : 'opacity .2s'; blk.classList.add('on'); Audio.silence(secs);
    if (e.dmg !== 0) G?.local?.damageSanity(e.dmg || 30);
    await wait(secs * 1000);
    blk.style.transition = 'opacity .6s'; blk.classList.remove('on'); setTimeout(() => { blk.style.transition = ''; }, 700);
  },
};

function fade(obj, key, secs) { const v0 = obj[key], t0 = performance.now(); const f = () => { const k = (performance.now() - t0) / 1000 / secs; obj[key] = Math.max(0, v0 * (1 - k)); if (k < 1) requestAnimationFrame(f); }; f(); }

const SKIN = { tahiel: '#c9a68e', maxi: '#d2ab8e', benja: '#c7a183', fran: '#caa58a' };
// La cara: piel gris pálida en bloques "mal comprimidos", dos huecos negros con un puntito blanco en el
// fondo y la boca: una línea finita que se abre de oreja a oreja. Si es una copia, tiene la piel del amigo,
// los ojos un poco separados de más, la cabeza torcida y la sonrisa estirada.
function drawFace(g, w, h, t, s, open, who, style) {
  g.clearRect(0, 0, w, h);
  const cx = w / 2 + (Math.random() - 0.5) * 18 * s, cy = h * 0.52 + (Math.random() - 0.5) * 18 * s;
  const R = Math.min(w, h) * 0.55 * s, tilt = (who ? 0.18 : 0) + Math.sin(t * 13) * 0.05 + (Math.random() < 0.15 ? (Math.random() - 0.5) * 0.4 : 0);
  g.save(); g.translate(cx, cy); g.rotate(tilt);
  if (style === 'split') g.translate((Math.random() - 0.5) * R * 0.3, 0);
  g.beginPath(); g.ellipse(0, 0, R * 0.78, R * 1.08, 0, 0, Math.PI * 2); g.closePath();
  g.fillStyle = style === 'dark' ? '#0a0a0a' : who ? SKIN[who] || '#c9a68e' : '#c4c4bc'; g.fill();
  g.save(); g.clip();
  const B = Math.max(8, R * 0.09) | 0;
  if (style !== 'dark') for (let y = -R * 1.1; y < R * 1.1; y += B) for (let x = -R * 0.8; x < R * 0.8; x += B) {
    const r = Math.random(); if (r > 0.45) continue;
    const v = 175 + (Math.random() - 0.5) * 70 | 0;
    g.fillStyle = r < 0.03 ? 'rgb(70,120,90)' : r < 0.05 ? 'rgb(140,70,130)' : `rgb(${v},${v - (who ? 25 : 2)},${v - (who ? 40 : 8)})`;
    g.fillRect(x + (Math.random() < 0.1 ? B * 0.5 : 0), y, B, B);
  }
  for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-R, (Math.random() - 0.5) * R * 2, R * 2, 2 + Math.random() * 5); }
  if (style !== 'dark') { g.fillStyle = 'rgba(30,30,30,.35)'; g.beginPath(); g.ellipse(-R * 0.4, R * 0.12, R * 0.18, R * 0.3, 0.2, 0, 7); g.ellipse(R * 0.4, R * 0.12, R * 0.18, R * 0.3, -0.2, 0, 7); g.fill(); }
  g.restore();
  if (who) { g.fillStyle = '#140f0c'; g.fillRect(-R * 0.8, -R * 1.1, R * 1.6, R * 0.35); } // pelo
  const ex = R * (who ? 0.38 : 0.28), ey = -R * 0.22;
  for (const sx of [-1, 1]) {
    const gr = g.createRadialGradient(sx * ex, ey, 2, sx * ex, ey, R * 0.2); gr.addColorStop(0, '#000'); gr.addColorStop(0.75, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(sx * ex, ey + (who && sx > 0 ? R * 0.04 : 0), R * 0.15, R * 0.2, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(sx * ex + (Math.random() - 0.5) * 3, ey + R * 0.02, Math.max(1.5, R * 0.012), 0, 7); g.fill();
  }
  const mw = R * (0.25 + open * 1.3), mh = R * (0.01 + open * 0.75), my = R * 0.42;
  g.fillStyle = '#000'; g.beginPath();
  g.moveTo(-mw / 2, my); g.quadraticCurveTo(0, my - mh * 0.25, mw / 2, my); g.quadraticCurveTo(0, my + mh * 1.2, -mw / 2, my); g.fill();
  if (who) { g.strokeStyle = '#000'; g.lineWidth = Math.max(2, R * 0.015); g.beginPath(); g.moveTo(-mw / 2, my); g.lineTo(-mw / 2 - R * 0.12, my - R * 0.1); g.moveTo(mw / 2, my); g.lineTo(mw / 2 + R * 0.12, my - R * 0.1); g.stroke(); }
  g.restore();
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.2})`; g.fillRect(0, Math.random() * h, w, 1 + Math.random() * 6); }
}
